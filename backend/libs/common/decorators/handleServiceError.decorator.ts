// Import NestJS common.
import { HttpStatus, Logger } from '@nestjs/common';

// Import TypeORM errors.
import { OptimisticLockVersionMismatchError, QueryFailedError } from 'typeorm';

// Import custom exception and error codes.
import { CustomException } from '../error-exceptions/customException';
import { ErrorCode } from '../enums/errorCode.enum';

// What went wrong stays in the server log. The client only gets a general message: a driver or runtime message can name tables, columns,
// constraints, values or hosts.
const logger = new Logger('HandleServiceError');

// The fields of a Postgres driver error read here (QueryFailedError.driverError).
type PostgresDriverError = { code?: string; constraint?: string };

export function HandleServiceError(errorCode: ErrorCode) {
    return function (target: object, propertyKey: string, descriptor: PropertyDescriptor) {
        const originalMethod = descriptor.value as (...args: unknown[]) => Promise<unknown>;

        descriptor.value = async function (this: unknown, ...args: unknown[]): Promise<unknown> {
            try {
                return (await originalMethod.apply(this, args)) as unknown;
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : 'Undefined or Unknown Error';

                // --- Case 1: CustomException ---
                // Thrown manually via CustomException. Already pre-formatted, re-throw as-is.
                if (error instanceof CustomException) throw error;

                const origin = `${target.constructor.name}.${propertyKey}`;
                const stack = error instanceof Error ? error.stack : undefined;

                // --- Case 2: OptimisticLockVersionMismatchError ---
                // Thrown by TypeORM when a version mismatch is detected (race condition).
                if (error instanceof OptimisticLockVersionMismatchError) {
                    logger.warn(`${origin}: ${errorMessage}`);
                    throw new CustomException(HttpStatus.CONFLICT, ErrorCode.RACE_CONDITION_ERROR, '[ERROR] Race condition error occurred. Please try again later.');
                }

                // --- Case 3: QueryFailedError ---
                // Thrown by TypeORM when a DB query fails (e.g. constraint violations, syntax errors).
                if (error instanceof QueryFailedError) {
                    const driverError = (error.driverError ?? {}) as PostgresDriverError;
                    const pgCode = driverError.code ?? '';

                    // --- Case 3a: DB connection / timeout errors ---
                    // PG codes: 08* = connection errors, 57P01 = admin shutdown, 57014 = query cancelled.
                    const isConnectionError = pgCode.startsWith('08') || pgCode === '57P01' || pgCode === '57014' || errorMessage.includes('ECONNRESET') || errorMessage.includes('ETIMEDOUT');

                    if (isConnectionError) {
                        logger.error(`${origin}: ${errorMessage}`, stack);
                        throw new CustomException(HttpStatus.SERVICE_UNAVAILABLE, ErrorCode.DB_CONNECTION_ERROR, '[ERROR] Database connection error. Please try again later.');
                    }

                    // --- Case 3b: Concurrent write conflict ---
                    // PG codes: 23505 = unique violation (a unique index caught what the locks missed), 40P01 = deadlock, 40001 = serialization failure.
                    // The transaction was rolled back, so retrying the same request is safe.
                    if (pgCode === '23505' || pgCode === '40P01' || pgCode === '40001') {
                        logger.warn(`${origin}: ${errorMessage}`);
                        throw new CustomException(HttpStatus.CONFLICT, ErrorCode.RACE_CONDITION_ERROR, '[ERROR] The data was changed by another request. Please try again.', {
                            pgCode,
                            constraint: driverError.constraint ?? null,
                        });
                    }

                    // --- Case 3c: Generic DB query error ---
                    // Covers constraint violations, syntax errors, and other query-level failures.
                    logger.error(`${origin}: ${errorMessage}`, stack);
                    throw new CustomException(HttpStatus.INTERNAL_SERVER_ERROR, ErrorCode.DB_QUERY_ERROR, '[ERROR] Database query error.', { pgCode });
                }

                // --- Case 4: Unknown / unexpected error ---
                // Catches anything not covered above (e.g. runtime errors, unhandled throws).
                logger.error(`${origin}: ${errorMessage}`, stack);
                throw new CustomException(HttpStatus.INTERNAL_SERVER_ERROR, errorCode, '[ERROR] An unexpected error occurred. Please try again later.');
            }
        };

        return descriptor;
    };
}
