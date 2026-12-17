// "%a_b%" for a LIKE pattern that matches "a_b" anywhere: % _ and \ in the input match themselves, not as wildcards. \ is Postgres's default LIKE escape.
export function containsPattern(text: string): string {
    return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}

// Trim a string field of a DTO (class-transformer @Transform). Anything else passes through for the validators to reject.
export const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

// One line of text as it is stored: Unicode NFC, runs of spaces as one, trimmed (a name typed or pasted from Excel).
export function cleanText(text: string): string {
    return text.normalize('NFC').replace(/\s+/g, ' ').trim();
}

// cleanText on a string field of a DTO (class-transformer @Transform).
export const clean = ({ value }: { value: unknown }) => (typeof value === 'string' ? cleanText(value) : value);

// A participant code as stored: trimmed and upper-case (class-transformer @Transform).
export const toCode = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim().toUpperCase() : value);
