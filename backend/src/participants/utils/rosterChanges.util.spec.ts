import { planRosterChanges } from '@src/participants/utils/rosterChanges.util';

describe('rosterChanges.util', () => {
    describe('planRosterChanges', () => {
        const existing = [
            { id: 'a', code: '1', name: 'An', isActive: true },
            { id: 'b', code: '2', name: 'Bình', isActive: true },
            { id: 'c', code: '3', name: 'Chi', isActive: false },
            { id: 'd', code: '4', name: 'Dũng', isActive: true },
        ];

        it('creates new codes, renames or brings back known ones, and deactivates the ones left out', () => {
            const changes = planRosterChanges(existing, [
                { code: '1', name: 'An' },
                { code: '2', name: 'Bình Minh' },
                { code: '3', name: 'Chi' },
                { code: '5', name: 'Em' },
            ]);

            expect(changes).toEqual({
                toCreate: [{ code: '5', name: 'Em' }],
                toUpdate: [
                    { id: 'b', name: 'Bình Minh' },
                    { id: 'c', name: 'Chi' },
                ],
                toDeactivate: ['d'],
            });
        });

        it('deactivates everyone for an empty roster, but leaves the inactive alone', () => {
            expect(planRosterChanges(existing, [])).toEqual({ toCreate: [], toUpdate: [], toDeactivate: ['a', 'b', 'd'] });
        });
    });
});
