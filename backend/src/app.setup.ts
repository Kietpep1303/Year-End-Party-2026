import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';

// Import class-validator.
import { ValidationError } from 'class-validator';

// Import the custom exception filter.
import { CustomExceptionFilter } from '@libs/common/error-exceptions/customExceptionFilter';
import { formatValidationErrors } from '@libs/common/error-exceptions/validationConstraint.util';

// Import utils.
import { parseTrustedProxies } from '@libs/common/utils/trustProxy.util';

// Everything the HTTP app needs besides its modules. Shared by main.ts and the e2e tests, so tests run the same pipeline as production.
export function configureApp(app: NestExpressApplication): void {
    const configService = app.get(ConfigService);

    // Enable CORS. ACCEPTED_ORIGINS is a comma-separated list; '*' or empty allows every origin (dev on a LAN).
    const acceptedOrigins: string[] = configService
        .get<string>('ACCEPTED_ORIGINS', '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
    const allowAllOrigins = !acceptedOrigins.length || acceptedOrigins.includes('*');

    app.enableCors({ origin: allowAllOrigins ? true : acceptedOrigins });

    // The proxies in front of the backend (nginx, the frontend) whose X-Forwarded-For is believed, so req.ip is the user's IP and
    // not the proxy's. List only our own proxies: anyone else could write a fake X-Forwarded-For.
    app.set('trust proxy', parseTrustedProxies(configService.get<string>('TRUST_PROXY')));

    // Use the custom exception filter.
    app.useGlobalFilters(new CustomExceptionFilter());

    // Enable validation pipe globally.
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            exceptionFactory: (errors: ValidationError[]) => {
                return new BadRequestException({
                    statusCode: 400,
                    error: 'Bad Request',
                    message: formatValidationErrors(errors),
                });
            },
        }),
    );
}
