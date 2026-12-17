import { startApp, statuses, TestContext } from './helpers';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';
import { PARTICIPANT_SORT_FIELDS } from '@src/participants/dto/participantsRequest.dto';

describe('Participants (e2e)', () => {
    let ctx: TestContext;
    const replace = (text: string) => ctx.call('PUT', '/participants', { text });
    const list = (query = '') => ctx.call('GET', `/participants?${query}`);
    const codes = async (query: string) => ((await list(query)).json.data as { code: string }[]).map((participant) => participant.code);

    beforeAll(async () => {
        ctx = await startApp();
    });

    beforeEach(async () => {
        await ctx.resetDatabase();
    });

    afterAll(async () => {
        await ctx.close();
    });

    it('saves a roster, then a second one: new codes created, names changed, the left-out deactivated', async () => {
        const first = await replace('1001 - Nguyễn Văn A\n1002\tTrần Thị B\n1003 Lê Văn C');
        expect(first.status).toBe(200);
        expect(first.json).toEqual({ active: 3, created: 3, updated: 0, deactivated: 0, duplicateCodes: [] });

        const second = await replace('1001 - Nguyễn Văn An\n1003 Lê Văn C\nab-4 | Phạm D\nab-4 | Again');
        expect(second.json).toEqual({ active: 3, created: 1, updated: 1, deactivated: 1, duplicateCodes: ['AB-4'] });

        expect(await codes('')).toEqual(['1001', '1003', 'AB-4']);
        expect(await codes('isActive=false')).toEqual(['1002']);
        expect((await list('isActive=all')).json.total).toBe(4);

        // Back in the roster: active again, same row.
        expect((await replace('1002 - Trần Thị B')).json).toMatchObject({ created: 0, updated: 1, deactivated: 3 });
        expect(await ctx.count(`SELECT count(*) FROM "participants"."participants"`)).toBe(4);
    });

    it('refuses a roster with a line it cannot read, and saves nothing', async () => {
        const response = await replace(`1 - A\n123456789 - Too long\nA_B - Bad code`);

        expect(statuses([response])).toEqual([`400:${ErrorCode.PARTICIPANT_ROSTER_INVALID}`]);
        expect(response.json.errorDetails).toEqual({
            total: 2,
            lines: [
                { line: 2, text: '123456789 - Too long', reason: 'CodeTooLong' },
                { line: 3, text: 'A_B - Bad code', reason: 'CodeCharacters' },
            ],
        });
        expect(await ctx.count(`SELECT count(*) FROM "participants"."participants"`)).toBe(0);
    });

    it('an empty roster deactivates everyone (numbers are drawn)', async () => {
        await replace('1 - A\n2 - B');

        expect((await replace('')).json).toMatchObject({ active: 0, deactivated: 2 });
        expect((await list()).json.total).toBe(0);
    });

    it('searches by code or name, with % and _ matching themselves', async () => {
        await replace('1001 - Nguyễn Văn A\n2002 - Trần 100% B\n3003 - Lê_C');

        expect(await codes('search=nguyễn')).toEqual(['1001']);
        expect(await codes('search=100')).toEqual(['1001', '2002']);
        expect(await codes('search=100%25')).toEqual(['2002']);
        expect(await codes('search=_')).toEqual(['3003']);
    });

    it('pages the list', async () => {
        await replace(Array.from({ length: 7 }, (_, index) => `${index + 1} - P${index + 1}`).join('\n'));

        const page = await list('page=2&limit=3');
        expect(page.json).toMatchObject({ page: 2, limit: 3, total: 7 });
        expect(page.json.data.map((participant: { code: string }) => participant.code)).toEqual(['4', '5', '6']);
    });

    describe('sorts by every column, both ways', () => {
        // C3 is inactive; the timestamps are set so each column has its own order.
        beforeEach(async () => {
            await replace('B2\tZed\tAdmin\nA1\tMai\tSales\nC3\tAn\tHR');
            await replace('B2 - Zed\nA1 - Mai');
            await ctx.db.query(`
                UPDATE "participants"."participants" SET
                    "created_at" = '2026-01-01'::timestamptz + (CASE "code" WHEN 'A1' THEN 3 WHEN 'B2' THEN 2 ELSE 1 END || ' hours')::interval,
                    "updated_at" = '2026-01-01'::timestamptz + (CASE "code" WHEN 'A1' THEN 1 WHEN 'B2' THEN 3 ELSE 2 END || ' hours')::interval
            `);
        });

        const ascending: Record<Exclude<(typeof PARTICIPANT_SORT_FIELDS)[number], 'isActive'>, string[]> = {
            code: ['A1', 'B2', 'C3'],
            name: ['C3', 'A1', 'B2'],
            department: ['B2', 'C3', 'A1'],
            createdAt: ['C3', 'B2', 'A1'],
            updatedAt: ['A1', 'C3', 'B2'],
        };

        it.each(Object.keys(ascending) as (keyof typeof ascending)[])('%s', async (sortBy) => {
            expect(await codes(`isActive=all&sortBy=${sortBy}&sortOrder=asc`)).toEqual(ascending[sortBy]);
            expect(await codes(`isActive=all&sortBy=${sortBy}&sortOrder=desc`)).toEqual([...ascending[sortBy]].reverse());
        });

        it('isActive (inactive first when ascending; ties by id)', async () => {
            expect((await codes('isActive=all&sortBy=isActive&sortOrder=asc'))[0]).toBe('C3');
            expect((await codes('isActive=all&sortBy=isActive&sortOrder=desc'))[2]).toBe('C3');
        });
    });

    it('adds one participant, and refuses a code already in the list', async () => {
        await replace('1001 - Nguyễn Văn A');
        await ctx.call('PATCH', `/participants/${(await list()).json.data[0].id}`, { isActive: false });

        const added = await ctx.call('POST', '/participants', { code: ' ab-7 ', name: '  Trần   Thị B ', department: 'Sales' });
        expect(added.status).toBe(201);
        expect(added.json).toMatchObject({ code: 'AB-7', name: 'Trần Thị B', department: 'Sales', isActive: true });

        const again = await ctx.call('POST', '/participants', { code: '1001', name: 'Someone' });
        expect(statuses([again])).toEqual([`409:${ErrorCode.PARTICIPANT_CODE_EXISTS}`]);
        expect(statuses([await ctx.call('POST', '/participants', { code: 'A_B', name: 'X' }), await ctx.call('POST', '/participants', { code: '123456789', name: 'X' })])).toEqual(
            Array(2).fill(`400:${ErrorCode.DTO_VALIDATION_ERROR}`),
        );
        expect(await codes('search=sales')).toEqual(['AB-7']);
    });

    it('changes a name or department, and sets a participant inactive and active again', async () => {
        await replace('1001 - Nguyễn Văn A\n1002 - Trần Thị B');
        const id = (await list()).json.data[0].id;

        const renamed = await ctx.call('PATCH', `/participants/${id}`, { name: 'Nguyễn Văn An', department: 'HR' });
        expect(renamed.json).toMatchObject({ code: '1001', name: 'Nguyễn Văn An', department: 'HR', isActive: true });

        expect((await ctx.call('PATCH', `/participants/${id}`, { isActive: false })).json).toMatchObject({ name: 'Nguyễn Văn An', isActive: false });
        expect(await codes('')).toEqual(['1002']);
        expect((await ctx.call('GET', '/draws/live')).json.participantCount).toBe(1);
        expect((await ctx.call('PATCH', `/participants/${id}`, { isActive: true })).json.isActive).toBe(true);

        const missing = await ctx.call('PATCH', '/participants/3f1c2b4e-6a7d-4c3e-9b1a-2d5e8f0a1b2c', { isActive: false });
        expect(statuses([missing, await ctx.call('PATCH', `/participants/${id}`, { isActive: 'no' })])).toEqual([`404:${ErrorCode.PARTICIPANT_NOT_FOUND}`, `400:${ErrorCode.DTO_VALIDATION_ERROR}`]);
    });

    it('keeps a department a roster line leaves out, and sets the one a tab-separated line gives', async () => {
        await replace('1001\tNguyễn Văn A\tSales');
        await replace('1001 - Nguyễn Văn A');
        expect((await list()).json.data[0].department).toBe('Sales');
        await replace('1001\tNguyễn Văn A\tHR');
        expect((await list()).json.data[0].department).toBe('HR');
    });

    it('rejects a bad query or body', async () => {
        expect(statuses([await list('sortBy=nope'), await list('limit=0'), await list('isActive=maybe'), await ctx.call('PUT', '/participants', {})])).toEqual(
            Array(4).fill(`400:${ErrorCode.DTO_VALIDATION_ERROR}`),
        );
    });
});
