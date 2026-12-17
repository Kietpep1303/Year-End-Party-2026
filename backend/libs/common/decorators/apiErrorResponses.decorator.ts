// Import NestJS common.
import { applyDecorators, HttpStatus } from '@nestjs/common';
import { ApiResponse } from '@nestjs/swagger';

// Import error codes.
import { ErrorCode } from '../enums/errorCode.enum';

// One way a route can fail, exactly as CustomExceptionFilter will serialise it.
export interface ApiErrorCase {
    status: HttpStatus;
    errorCode: ErrorCode;
    message: string;
    errorDetails?: unknown;
    // Swagger example key. Defaults to the ErrorCode name; set it when one code is thrown for two reasons.
    name?: string;
    // What the dropdown shows for the example, and the note after the message in the response description. Both default to the error code;
    // set them when one code covers several reasons (a batch error lists the error of each entry).
    summary?: string;
    detail?: string;
}

// Swagger keeps a single response per status code, so a second @ApiResponse({ status: 409 }) silently
// replaces the first. Every case of a route must therefore go through ONE call: they are grouped by
// status here, and each errorCode becomes a named example in the Swagger UI dropdown.
export function ApiErrorResponses(...cases: ApiErrorCase[]) {
    const casesByStatus = new Map<number, ApiErrorCase[]>();
    for (const errorCase of cases) casesByStatus.set(errorCase.status, [...(casesByStatus.get(errorCase.status) ?? []), errorCase]);

    return applyDecorators(
        ...[...casesByStatus].map(([status, group]) =>
            ApiResponse({
                status,
                description: group
                    .map((errorCase) => `- \`${errorCase.errorCode}\` **${ErrorCode[errorCase.errorCode]}** — ${errorCase.message}${errorCase.detail ? ` (${errorCase.detail})` : ''}`)
                    .join('\n'),
                content: {
                    'application/json': {
                        examples: Object.fromEntries(
                            group.map((errorCase) => [
                                errorCase.name ?? ErrorCode[errorCase.errorCode],
                                {
                                    summary: errorCase.summary ?? `${errorCase.errorCode} ${ErrorCode[errorCase.errorCode]}`,
                                    value: { status, errorCode: errorCase.errorCode, message: errorCase.message, errorDetails: errorCase.errorDetails ?? {} },
                                },
                            ]),
                        ),
                    },
                },
            }),
        ),
    );
}

// --- Cases shared by every module ---

// Global ValidationPipe. errorDetails lists every failing field with its per-constraint code (8100+).
export const DTO_VALIDATION_ERROR_CASE: ApiErrorCase = {
    status: HttpStatus.BAD_REQUEST,
    errorCode: ErrorCode.DTO_VALIDATION_ERROR,
    message: '[ERROR] DTO Validation Error',
    errorDetails: [{ errorObject: 'name', errorMessages: [{ errorCode: ErrorCode.IS_NOT_EMPTY_ERROR, errorMessage: 'name should not be empty' }] }],
};

// What @HandleServiceError turns an unplanned failure into. `serviceErrorCode` is the one the route's
// service method is decorated with.
export function serviceErrorCases(serviceErrorCode: ErrorCode): ApiErrorCase[] {
    return [
        { status: HttpStatus.SERVICE_UNAVAILABLE, errorCode: ErrorCode.DB_CONNECTION_ERROR, message: '[ERROR] Database connection error. Please try again later.' },
        { status: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: ErrorCode.DB_QUERY_ERROR, message: '[ERROR] Database query error.', errorDetails: { pgCode: '23502' } },
        { status: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: serviceErrorCode, message: '[ERROR] An unexpected error occurred. Please try again later.' },
    ];
}
