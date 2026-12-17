import { containsPattern } from '@libs/common/utils/text.util';

describe('text.util', () => {
    describe('containsPattern', () => {
        it('wraps plain text in % so it matches anywhere', () => {
            expect(containsPattern('chair')).toBe('%chair%');
        });

        it('escapes % _ and \\ so they match themselves', () => {
            expect(containsPattern('100%')).toBe('%100\\%%');
            expect(containsPattern('a_b')).toBe('%a\\_b%');
            expect(containsPattern('C:\\temp')).toBe('%C:\\\\temp%');
            expect(containsPattern('%_\\')).toBe('%\\%\\_\\\\%');
        });

        it('leaves other characters, including quotes and regex characters, alone', () => {
            expect(containsPattern(`O'Brien [1].*`)).toBe(`%O'Brien [1].*%`);
        });
    });
});
