// "%a_b%" for a LIKE pattern that matches "a_b" anywhere: % _ and \ in the input match themselves, not as wildcards. \ is Postgres's default LIKE escape.
export function containsPattern(text: string): string {
    return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}

// Trim a string field of a DTO (class-transformer @Transform). Anything else passes through for the validators to reject.
export const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
