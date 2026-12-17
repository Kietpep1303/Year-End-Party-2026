import { NestFactory } from '@nestjs/core';

// Import nestjs common.
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';

// Import swagger.
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

// Import the app module and its shared setup.
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap() {
    const app = await NestFactory.create<NestExpressApplication>(AppModule);
    const configService = app.get(ConfigService);

    configureApp(app);

    const config = new DocumentBuilder().setTitle('Lucky Draw Backend API').setVersion('1.0').build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api/docs', app, document);

    // Close the live event streams (SSE) before the process exits, so a restart is not held up by open connections.
    app.enableShutdownHooks();

    const host = configService.get<string>('APP_HOST', '0.0.0.0');
    const port = configService.get<number>('APP_PORT', 3000);
    await app.listen(port, host);

    Logger.log(`Server is running on: http://${host}:${port}`);
    Logger.log(`Swagger documentation: http://${host}:${port}/api/docs`);
}
void bootstrap();
