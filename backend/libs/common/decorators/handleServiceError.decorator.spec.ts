import { HttpStatus, Logger } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

import { HandleServiceError } from '@libs/common/decorators/handleServiceError.decorator';
import { CustomException } from '@libs/common/error-exceptions/customException';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

// A service whose only method fails with a Postgres error of the given code.
class FailingService {
    constructor(private readonly pgCode: string) {}

    @HandleServiceError(ErrorCode.UNKNOWN_ERROR)
    async run(): Promise<void> {
        await Promise.resolve();
        throw new QueryFailedError('INSERT ...', [], Object.assign(new Error('pg error'), { code: this.pgCode, constraint: 'UQ_example' }));
    }

    @HandleServiceError(ErrorCode.UNKNOWN_ERROR)
    async crash(): Promise<void> {
        await Promise.resolve();
        throw new Error('connect ECONNREFUSED 10.0.0.5:5432');
    }
}

// The body the client gets when `run` fails.
const bodyOf = async (run: () => Promise<void>): Promise<string> => {
    try {
        await run();
    } catch (error) {
        return JSON.stringify((error as CustomException).getResponse());
    }
    throw new Error('Expected the service to fail.');
};

const responseOf = async (pgCode: string): Promise<{ status: number; errorCode: number }> => {
    try {
        await new FailingService(pgCode).run();
    } catch (error) {
        const exception = error as CustomException;
        return { status: exception.getStatus(), errorCode: (exception.getResponse() as { errorCode: number }).errorCode };
    }
    throw new Error('Expected the service to fail.');
};

describe('HandleServiceError', () => {
    let errorSpy: jest.SpyInstance;

    beforeAll(() => {
        errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    });

    afterAll(() => jest.restoreAllMocks());

    it.each(['23505', '40P01', '40001'])('answers a concurrent write conflict (%s) with 409', async (pgCode) => {
        expect(await responseOf(pgCode)).toEqual({ status: HttpStatus.CONFLICT, errorCode: ErrorCode.RACE_CONDITION_ERROR });
    });

    it('answers a lost connection with 503', async () => {
        expect(await responseOf('08006')).toEqual({ status: HttpStatus.SERVICE_UNAVAILABLE, errorCode: ErrorCode.DB_CONNECTION_ERROR });
    });

    it('answers any other query error with 500', async () => {
        expect(await responseOf('23502')).toEqual({ status: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: ErrorCode.DB_QUERY_ERROR });
    });

    it('keeps the driver and runtime messages in the server log, out of the response', async () => {
        for (const pgCode of ['23502', '08006']) expect(await bodyOf(() => new FailingService(pgCode).run())).not.toContain('pg error');

        const body = await bodyOf(() => new FailingService('').crash());
        expect(body).not.toContain('ECONNREFUSED');
        expect(body).not.toContain('10.0.0.5');
        expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('FailingService.crash: connect ECONNREFUSED'), expect.any(String));
    });
});
