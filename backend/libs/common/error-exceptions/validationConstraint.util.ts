import { ValidationError } from 'class-validator';

// Import error codes.
import { ErrorCode } from '../enums/errorCode.enum';

// Map class-validator `ValidationError.constraints` keys → ErrorCode (same order / meaning as errorCode.enum.ts DTO block).
// Keys must match class-validator constraint names (see node_modules/class-validator decorators, e.g. IS_UUID → 'isUuid').
// DTO_VALIDATION_ERROR (8001) is applied at HTTP layer for the whole validation response, not per-constraint.
// UNKNOWN_CONSTRAINT_ERROR (8199) is used in collectFormattedErrors when a key is missing from this map.
const CONSTRAINT_ERROR_CODE_MAP: Record<string, ErrorCode> = {
    isNotEmpty: ErrorCode.IS_NOT_EMPTY_ERROR,
    isString: ErrorCode.IS_STRING_ERROR,
    isNumber: ErrorCode.IS_NUMBER_ERROR,
    isBoolean: ErrorCode.IS_BOOLEAN_ERROR,
    isArray: ErrorCode.IS_ARRAY_ERROR,
    isObject: ErrorCode.IS_OBJECT_ERROR,
    isDate: ErrorCode.IS_DATE_ERROR,
    isEmail: ErrorCode.IS_EMAIL_ERROR,
    isUrl: ErrorCode.IS_URL_ERROR,
    isIP: ErrorCode.IS_IP_ERROR,
    isInt: ErrorCode.IS_INT_ERROR,
    isEnum: ErrorCode.IS_ENUM_ERROR,
    minLength: ErrorCode.MIN_LENGTH_ERROR,
    maxLength: ErrorCode.MAX_LENGTH_ERROR,
    min: ErrorCode.MIN_ERROR,
    max: ErrorCode.MAX_ERROR,
    matches: ErrorCode.MATCHES_ERROR,
    isStrongPassword: ErrorCode.IS_STRONG_PASSWORD_ERROR,
    whitelistValidation: ErrorCode.WHITELISTED_ERROR,
    isUuid: ErrorCode.IS_UUID_ERROR,
    isDateString: ErrorCode.IS_DATE_STRING_ERROR,
    isIn: ErrorCode.IS_IN_ERROR,
    nestedValidation: ErrorCode.NESTED_VALIDATION_ERROR,
    arrayMaxSize: ErrorCode.ARRAY_MAX_SIZE_ERROR,
    arrayUnique: ErrorCode.ARRAY_UNIQUE_ERROR,
    arrayMinSize: ErrorCode.ARRAY_MIN_SIZE_ERROR,
};

// Shape of each error message entry inside a field's error list.
export interface ValidationErrorMessage {
    errorCode: number;
    errorMessage: string;
}

// Shape of a single field's validation error block.
export interface FormattedValidationError {
    errorObject: string;
    errorMessages: ValidationErrorMessage[];
}

// The path of a nested property: "locations[2].name" for the name of the third entry of locations.
function joinPath(parentPath: string, property: string): string {
    if (!parentPath) return property;
    return /^\d+$/.test(property) ? `${parentPath}[${property}]` : `${parentPath}.${property}`;
}

function collectFormattedErrors(error: ValidationError, out: FormattedValidationError[], parentPath = ''): void {
    const path = joinPath(parentPath, error.property);
    const messages = Object.entries(error.constraints || {}).map(([constraint, message]) => ({
        errorCode: CONSTRAINT_ERROR_CODE_MAP[constraint] ?? ErrorCode.UNKNOWN_CONSTRAINT_ERROR,
        errorMessage: message,
    }));
    if (messages.length > 0) {
        out.push({ errorObject: path, errorMessages: messages });
    }
    for (const child of error.children ?? []) {
        collectFormattedErrors(child, out, path);
    }
}

// Format raw class-validator ValidationError[] into a structured per-field error shape.
// Nested @ValidateNested failures live under children; without recursion only the parent
// property appears with empty errorMessages. errorObject is the full path from the body, so an entry of an array can be told apart:
// "name" for a top-level field, "locations[2].name" for the name of the third location.
export function formatValidationErrors(errors: ValidationError[]): FormattedValidationError[] {
    const out: FormattedValidationError[] = [];
    for (const error of errors) {
        collectFormattedErrors(error, out);
    }
    return out;
}
