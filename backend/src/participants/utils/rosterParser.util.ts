// Import constants.
import { PARTICIPANT_CODE_MAX_LENGTH, PARTICIPANT_NAME_MAX_LENGTH } from '@libs/common/constants/participants.constants';

export interface RosterEntry {
    code: string;
    name: string;
}

export interface RosterLineError {
    line: number;
    text: string;
    reason: 'CodeTooLong' | 'CodeCharacters' | 'NameTooLong';
}

export interface ParsedRoster {
    entries: RosterEntry[];
    errors: RosterLineError[];
    duplicateCodes: string[];
}

// The cards have a reel for 0-9, A-Z, "-" and "#"; any other character could not be shown.
const CODE_PATTERN = /^[0-9A-Z#-]+$/;

// Split one line into a code and a name. Accepted, in this order:
//   "1001<TAB>Nguyễn Văn A"      tab-separated (what a CSV import and a paste from Excel give)
//   "1001 - Nguyễn Văn A"        code, then one of - – , : | , then the name
//   "1001 Nguyễn Văn A"          a code that starts with a digit, then the name
//   "1001"                       a code alone
//   "Nguyễn Văn A"               a name alone: the code is its place in the list (001, 002, ...)
function splitLine(line: string, place: number): RosterEntry {
    if (line.includes('\t')) {
        const [code, ...rest] = line
            .split('\t')
            .map((part) => part.trim())
            .filter(Boolean);
        return { code, name: rest.join(' ') };
    }

    const separated = line.match(/^(\S+)\s*[-–,:|]\s*(.+)$/) ?? line.match(/^(\d\S*)\s+(.+)$/);
    if (separated) return { code: separated[1], name: separated[2] };
    if (/^\d+$/.test(line)) return { code: line, name: '' };
    return { code: String(place).padStart(3, '0'), name: line };
}

function lineError(entry: RosterEntry): RosterLineError['reason'] | null {
    if (entry.code.length > PARTICIPANT_CODE_MAX_LENGTH) return 'CodeTooLong';
    if (!CODE_PATTERN.test(entry.code)) return 'CodeCharacters';
    if (entry.name.length > PARTICIPANT_NAME_MAX_LENGTH) return 'NameTooLong';
    return null;
}

// Read a roster: one participant per line (";" also ends a line). Codes are upper-cased; a code seen again keeps its first line.
export function parseRosterText(text: string): ParsedRoster {
    const entries: RosterEntry[] = [];
    const errors: RosterLineError[] = [];
    const duplicateCodes = new Set<string>();
    const seenCodes = new Set<string>();

    text.split(/\r?\n|;/).forEach((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return;

        const split = splitLine(line, entries.length + 1);
        const entry = { code: split.code.toUpperCase(), name: split.name.normalize('NFC').replace(/\s+/g, ' ').trim() };
        const reason = lineError(entry);
        if (reason) return void errors.push({ line: index + 1, text: line, reason });
        if (seenCodes.has(entry.code)) return void duplicateCodes.add(entry.code);

        seenCodes.add(entry.code);
        entries.push(entry);
    });

    return { entries, errors, duplicateCodes: [...duplicateCodes] };
}
