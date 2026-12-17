import { parseRosterText } from '@src/participants/utils/rosterParser.util';

describe('rosterParser.util', () => {
    describe('parseRosterText', () => {
        it('reads tab-separated, separated, digit-led and code-only lines', () => {
            const { entries, errors } = parseRosterText('1001\tNguyễn Văn A\n1002 - Trần Thị B\nab-3 | Lê C\n1004 Phạm   Văn D\n1005');

            expect(errors).toEqual([]);
            expect(entries).toEqual([
                { code: '1001', name: 'Nguyễn Văn A' },
                { code: '1002', name: 'Trần Thị B' },
                { code: 'AB-3', name: 'Lê C' },
                { code: '1004', name: 'Phạm Văn D' },
                { code: '1005', name: '' },
            ]);
        });

        it('reads the department from a third tab-separated column', () => {
            expect(parseRosterText('1001\tNguyễn Văn A\tSales  Team\n1002\t\tHR').entries).toEqual([
                { code: '1001', name: 'Nguyễn Văn A', department: 'Sales Team' },
                { code: '1002', name: '', department: 'HR' },
            ]);
        });

        it('numbers a name without a code by its place in the list', () => {
            expect(parseRosterText('Nguyễn Văn A\nTrần Thị B').entries).toEqual([
                { code: '001', name: 'Nguyễn Văn A' },
                { code: '002', name: 'Trần Thị B' },
            ]);
        });

        it('splits lines on ";" and skips blank lines', () => {
            expect(parseRosterText('1;2\r\n\r\n  3  ').entries.map((entry) => entry.code)).toEqual(['1', '2', '3']);
        });

        it('keeps the first line of a code and reports the repeats', () => {
            const { entries, duplicateCodes } = parseRosterText('7 - A\n7 - B\n7 - C');

            expect(entries).toEqual([{ code: '7', name: 'A' }]);
            expect(duplicateCodes).toEqual(['7']);
        });

        it('reports codes the cards cannot show, and names that are too long', () => {
            const { entries, errors } = parseRosterText(`123456789 - A\nAB_1 - B\n9 - ${'x'.repeat(121)}`);

            expect(entries).toEqual([]);
            expect(errors.map((error) => [error.line, error.reason])).toEqual([
                [1, 'CodeTooLong'],
                [2, 'CodeCharacters'],
                [3, 'NameTooLong'],
            ]);
        });
    });
});
