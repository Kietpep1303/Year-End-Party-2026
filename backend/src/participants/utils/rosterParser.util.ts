// Import constants.
import { PARTICIPANT_CODE_MAX_LENGTH, PARTICIPANT_CODE_PATTERN, PARTICIPANT_DEPARTMENT_MAX_LENGTH, PARTICIPANT_NAME_MAX_LENGTH } from '@libs/common/constants/participants.constants';

// Import utils.
import { cleanText } from '@libs/common/utils/text.util';

export interface RosterEntry {
    code: string;
    name: string;
    // Only a tab-separated line (a CSV or a paste from Excel) has a third column, the department. Left out: the participant keeps theirs.
    department?: string;
}

export interface RosterLineError {
    line: number;
    text: string;
    reason: 'CodeTooLong' | 'CodeCharacters' | 'NameTooLong' | 'DepartmentTooLong';
}

export interface ParsedRoster {
    entries: RosterEntry[];
    errors: RosterLineError[];
    duplicateCodes: string[];
}

// Split one line into a code and a name. Accepted, in this order:
//   "1001<TAB>Nguyễn Văn A<TAB>Sales"   tab-separated (what a CSV import and a paste from Excel give), the department third
//   "1001 - Nguyễn Văn A"        code, then one of - – , : | , then the name
//   "1001 Nguyễn Văn A"          a code that starts with a digit, then the name
//   "1001"                       a code alone
//   "Nguyễn Văn A"               a name alone: the code is its place in the list (001, 002, ...)
function splitLine(line: string, place: number): RosterEntry {
    if (line.includes('\t')) {
        const [code, name = '', department] = line.split('\t').map((part) => part.trim());
        return department === undefined ? { code, name } : { code, name, department };
    }

    const separated = line.match(/^(\S+)\s*[-–,:|]\s*(.+)$/) ?? line.match(/^(\d\S*)\s+(.+)$/);
    if (separated) return { code: separated[1], name: separated[2] };
    if (/^\d+$/.test(line)) return { code: line, name: '' };
    return { code: String(place).padStart(3, '0'), name: line };
}

function lineError(entry: RosterEntry): RosterLineError['reason'] | null {
    if (entry.code.length > PARTICIPANT_CODE_MAX_LENGTH) return 'CodeTooLong';
    if (!PARTICIPANT_CODE_PATTERN.test(entry.code)) return 'CodeCharacters';
    if (entry.name.length > PARTICIPANT_NAME_MAX_LENGTH) return 'NameTooLong';
    if ((entry.department?.length ?? 0) > PARTICIPANT_DEPARTMENT_MAX_LENGTH) return 'DepartmentTooLong';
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
        const entry: RosterEntry = { code: split.code.toUpperCase(), name: cleanText(split.name) };
        if (split.department !== undefined) entry.department = cleanText(split.department);
        const reason = lineError(entry);
        if (reason) return void errors.push({ line: index + 1, text: line, reason });
        if (seenCodes.has(entry.code)) return void duplicateCodes.add(entry.code);

        seenCodes.add(entry.code);
        entries.push(entry);
    });

    return { entries, errors, duplicateCodes: [...duplicateCodes] };
}
