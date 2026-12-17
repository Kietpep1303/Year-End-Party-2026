import { startApp, statuses, TestContext } from './helpers';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';
import { DEFAULT_DRAW_SETTINGS } from '@libs/common/constants/settings.constants';

describe('Settings and prizes (e2e)', () => {
    let ctx: TestContext;

    beforeAll(async () => {
        ctx = await startApp();
    });

    beforeEach(async () => {
        await ctx.resetDatabase();
    });

    afterAll(async () => {
        await ctx.close();
    });

    describe('settings', () => {
        it('starts at the defaults, changes only the fields sent, and resets', async () => {
            expect((await ctx.call('GET', '/settings')).json).toMatchObject(DEFAULT_DRAW_SETTINGS);

            const patched = await ctx.call('PATCH', '/settings', { winnersPerBoard: 30, nameStyle: 'Mix', sound: false });
            expect(patched.status).toBe(200);
            expect(patched.json).toMatchObject({ ...DEFAULT_DRAW_SETTINGS, winnersPerBoard: 30, nameStyle: 'Mix', sound: false });

            expect((await ctx.call('POST', '/settings/reset')).json).toMatchObject(DEFAULT_DRAW_SETTINGS);
        });

        it('keeps the lowest number at or below the highest, across requests', async () => {
            await ctx.call('PATCH', '/settings', { maxNumber: 100 });

            const response = await ctx.call('PATCH', '/settings', { minNumber: 500 });
            expect(statuses([response])).toEqual([`400:${ErrorCode.SETTINGS_NUMBER_RANGE_INVALID}`]);
            expect(response.json.errorDetails).toEqual({ minNumber: 500, maxNumber: 100 });
            expect((await ctx.call('PATCH', '/settings', { minNumber: 100 })).status).toBe(200);
        });

        it('rejects values out of range, null and unknown fields', async () => {
            const responses = await Promise.all([
                ctx.call('PATCH', '/settings', { winnersPerBoard: 29 }),
                ctx.call('PATCH', '/settings', { firePerSecond: 21 }),
                ctx.call('PATCH', '/settings', { darknessPercent: 1.5 }),
                ctx.call('PATCH', '/settings', { nameStyle: 'Spin' }),
                ctx.call('PATCH', '/settings', { sound: null }),
                ctx.call('PATCH', '/settings', { colour: 'red' }),
            ]);
            expect(statuses(responses)).toEqual(Array(6).fill(`400:${ErrorCode.DTO_VALIDATION_ERROR}`));
        });
    });

    describe('prizes', () => {
        it('lists the six tiers from the top, with the tier name while none is set', async () => {
            const response = await ctx.call('GET', '/prizes');

            expect(response.json.map((prize: { tier: string; displayName: string }) => [prize.tier, prize.displayName])).toEqual([
                ['Special', 'Special Prize'],
                ['First', 'First Prize'],
                ['Second', 'Second Prize'],
                ['Third', 'Third Prize'],
                ['Fourth', 'Fourth Prize'],
                ['Consolation', 'Consolation Prize'],
            ]);
        });

        it('sets a name (trimmed), and an empty one goes back to the tier name', async () => {
            expect((await ctx.call('PATCH', '/prizes/First', { name: '  Xe máy Honda Vision  ' })).json).toMatchObject({
                tier: 'First',
                name: 'Xe máy Honda Vision',
                displayName: 'Xe máy Honda Vision',
            });
            expect((await ctx.call('PATCH', '/prizes/First', { name: '' })).json).toMatchObject({ name: '', displayName: 'First Prize' });
        });

        it('rejects an unknown tier and a name over 80 characters', async () => {
            expect(statuses([await ctx.call('PATCH', '/prizes/Fifth', { name: 'x' }), await ctx.call('PATCH', '/prizes/First', { name: 'x'.repeat(81) })])).toEqual([
                `400:${ErrorCode.HTTP_EXCEPTION}`,
                `400:${ErrorCode.DTO_VALIDATION_ERROR}`,
            ]);
        });
    });
});
