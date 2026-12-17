// Import class-validator.
import { ValidateIf, ValidationOptions } from 'class-validator';

// Like @IsOptional(), but only a missing key skips validation. @IsOptional() also lets null through, which would then reach a NOT NULL
// column, or a TypeORM where clause that ignores null and matches any row. Use it on optional fields that cannot be cleared.
export function IsOptionalNonNull(validationOptions?: ValidationOptions): PropertyDecorator {
    return ValidateIf((_, value: unknown) => value !== undefined, validationOptions);
}
