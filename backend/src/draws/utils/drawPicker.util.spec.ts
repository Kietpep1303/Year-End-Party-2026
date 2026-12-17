import { exclusionsOf, formatDrawNumber, pickNumbers, pickParticipants, pickRandom, pickWinners } from '@src/draws/utils/drawPicker.util';

const none = () => exclusionsOf([]);

describe('drawPicker.util', () => {
    describe('pickRandom', () => {
        it('picks each item at most once and never more than there are', () => {
            const picked = pickRandom([1, 2, 3, 4, 5], 10);

            expect(picked).toHaveLength(5);
            expect(new Set(picked).size).toBe(5);
        });

        it('leaves the pool as it was', () => {
            const pool = [1, 2, 3];
            pickRandom(pool, 2);

            expect(pool).toEqual([1, 2, 3]);
        });
    });

    describe('formatDrawNumber', () => {
        it('pads to the digits of the highest number', () => {
            expect(formatDrawNumber(42, 999999)).toBe('000042');
            expect(formatDrawNumber(7, 99)).toBe('07');
            expect(formatDrawNumber(5, 9)).toBe('5');
        });
    });

    describe('pickParticipants', () => {
        const participants = [
            { id: 'a', code: '1', name: 'An' },
            { id: 'b', code: '2', name: 'Bình' },
            { id: 'c', code: '3', name: 'Chi' },
        ];

        it('skips the excluded', () => {
            const winners = pickParticipants(participants, 3, exclusionsOf([{ participantId: 'b', numberValue: null }]));

            expect(winners.map((winner) => winner.participantId).sort()).toEqual(['a', 'c']);
            expect(winners.every((winner) => winner.numberValue === null)).toBe(true);
        });
    });

    describe('pickNumbers', () => {
        it('picks distinct free numbers in the range, padded', () => {
            const winners = pickNumbers({ min: 1, max: 10 }, 10, exclusionsOf([{ participantId: null, numberValue: 3 }]));
            const values = winners.map((winner) => winner.numberValue);

            expect(values).toHaveLength(9);
            expect(new Set(values).size).toBe(9);
            expect(values).not.toContain(3);
            expect(winners.every((winner) => winner.code.length === 2 && winner.participantId === null)).toBe(true);
        });

        it('draws from a wide range without listing it', () => {
            const winners = pickNumbers({ min: 0, max: 999999 }, 50, none());

            expect(new Set(winners.map((winner) => winner.numberValue)).size).toBe(50);
            expect(winners.every((winner) => winner.code.length === 6)).toBe(true);
        });

        it('returns nothing when every number is taken', () => {
            expect(pickNumbers({ min: 5, max: 5 }, 1, exclusionsOf([{ participantId: null, numberValue: 5 }]))).toEqual([]);
        });
    });

    describe('pickWinners', () => {
        it('draws numbers only while the roster is empty', () => {
            expect(pickWinners([], { min: 1, max: 3 }, 1, none())[0].numberValue).not.toBeNull();
            expect(pickWinners([{ id: 'a', code: '1', name: 'An' }], { min: 1, max: 3 }, 1, none())[0].participantId).toBe('a');
        });
    });
});
