import { planRosterChanges } from '@src/participants/utils/rosterChanges.util';

describe('rosterChanges.util', () => {
    describe('planRosterChanges', () => {
        const existing = [
            { id: 'a', code: '1', name: 'An', department: 'Sales', isActive: true },
            { id: 'b', code: '2', name: 'Bình', department: '', isActive: true },
            { id: 'c', code: '3', name: 'Chi', department: '', isActive: false },
            { id: 'd', code: '4', name: 'Dũng', department: '', isActive: true },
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

        it('sets the department of a line that has one, and keeps it for a line without', () => {
            expect(
                planRosterChanges(existing, [
                    { code: '1', name: 'An', department: 'HR' },
                    { code: '2', name: 'Bình' },
                    { code: '4', name: 'Dũng', department: '' },
                ]),
            ).toEqual({
                toCreate: [],
                toUpdate: [{ id: 'a', name: 'An', department: 'HR' }],
                toDeactivate: [],
            });
        });

        it('deactivates everyone for an empty roster, but leaves the inactive alone', () => {
            expect(planRosterChanges(existing, [])).toEqual({ toCreate: [], toUpdate: [], toDeactivate: ['a', 'b', 'd'] });
        });
    });
});
