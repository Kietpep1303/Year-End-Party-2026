import { ApiResponse, startApp, statuses, TestContext } from './helpers';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';
import { DrawsService } from '@src/draws/services/draws.service';

describe('Draws (e2e)', () => {
    let ctx: TestContext;
    const live = async () => (await ctx.call('GET', '/draws/live')).json;
    // New Board In, then Out: the board comes in after its page.
    const newBoard = async () => {
        const response = await ctx.call('POST', '/draws/boards');
        await ctx.call('PATCH', '/draws/stage', { boardIntro: false });
        return response;
    };
    const reveal = async (shots: number) => {
        const service = ctx.app.get(DrawsService);
        for (let i = 0; i < shots; i++) await service.revealNextCell();
    };
    const roster = (count: number) => ctx.call('PUT', '/participants', { text: Array.from({ length: count }, (_, index) => `${1000 + index} - Person ${index}`).join('\n') });
    const shownCodes = (response: ApiResponse) => response.json.board.cells.filter((cell: { code: string | null }) => cell.code).map((cell: { code: string }) => cell.code);

    beforeAll(async () => {
        ctx = await startApp();
    });

    beforeEach(async () => {
        await ctx.resetDatabase();
    });

    afterAll(async () => {
        await ctx.close();
    });

    it('has no board before the first one is made', async () => {
        expect(await live()).toMatchObject({ round: null, board: null, rerolls: [], participantCount: 0, holding: false });
    });

    it('draws numbers while the roster is empty, hidden until fired, padded to the digits of the highest number', async () => {
        await ctx.call('PATCH', '/settings', { winnersPerBoard: 30, minNumber: 1, maxNumber: 500 });
        const response = await newBoard();

        expect(response.status).toBe(201);
        expect(response.json.board).toMatchObject({ number: 1, base: 0, phase: 'Idle', revealedCount: 0 });
        expect(response.json.board.cells).toHaveLength(30);
        expect(response.json.board.cells.every((cell: { code: null; codeLength: number }) => cell.code === null && cell.codeLength === 3)).toBe(true);

        await ctx.skipWipe();
        await reveal(2);
        const state = await live();
        expect(state.board).toMatchObject({ phase: 'Running', revealedCount: 2 });
        expect(state.board.cells.slice(0, 3).map((cell: { code: string | null }) => cell.code !== null)).toEqual([true, true, false]);
        expect(state.board.cells[0]).toMatchObject({ prizeTier: 'Special', code: expect.stringMatching(/^\d{3}$/) });
        expect(state.round).toEqual({ number: 1, winnerCount: 2 });
    });

    it('fires nothing while the page before the board is up, the board comes in, is out, or a reroll runs', async () => {
        await roster(40);
        const shown = await ctx.call('POST', '/draws/boards');
        expect(shown.json.stage).toMatchObject({ boardVisible: true, boardIntro: true });
        await ctx.skipWipe();
        await reveal(1);
        expect((await live()).board.revealedCount).toBe(0);
        expect(statuses([await ctx.call('POST', '/draws/rerolls', { positions: [0] })])).toEqual([`409:${ErrorCode.DRAW_BOARD_HIDDEN}`]);

        const entered = await ctx.call('PATCH', '/draws/stage', { boardIntro: false });
        expect(entered.json.stage.boardIntro).toBe(false);
        await reveal(1);
        expect((await live()).board.revealedCount).toBe(0);

        await ctx.skipWipe();
        await ctx.call('PATCH', '/draws/stage', { boardVisible: false });
        await reveal(1);
        expect((await live()).board.revealedCount).toBe(0);
    });

    it('plays the show scenes, fires nothing until the board scene, and waits for the board to come in again', async () => {
        await roster(40);
        await newBoard();
        await ctx.skipWipe();

        const logo = await ctx.call('PATCH', '/draws/stage', { showCue: 'Logo' });
        expect(logo.json.stage).toMatchObject({ showCue: 'Logo', showPaused: false });
        await reveal(1);
        expect((await live()).board.revealedCount).toBe(0);

        const paused = await ctx.call('PATCH', '/draws/stage', { showPaused: true });
        expect(paused.json.stage).toMatchObject({ showCue: 'Logo', showPaused: true });
        const replay = await ctx.call('PATCH', '/draws/stage', { showCue: 'Logo' });
        expect(replay.json.stage.showPaused).toBe(false);
        expect(new Date(replay.json.stage.showCueAt).getTime()).toBeGreaterThan(new Date(logo.json.stage.showCueAt).getTime());

        await ctx.call('PATCH', '/draws/stage', { showCue: 'Board' });
        await reveal(1);
        expect((await live()).board.revealedCount).toBe(0);
        await ctx.skipWipe();
        await reveal(1);
        expect((await live()).board.revealedCount).toBe(1);

        const rolling = await ctx.call('POST', '/draws/rerolls', { positions: [0] });
        expect(rolling.status).toBe(201);
        expect(statuses([await ctx.call('PATCH', '/draws/stage', { showCue: 'Prize' })])).toEqual([`409:${ErrorCode.DRAW_REROLL_IN_PROGRESS}`]);
        expect(statuses([await ctx.call('PATCH', '/draws/stage', { prizeTier: 'Fourth' })])).toEqual([`409:${ErrorCode.DRAW_REROLL_IN_PROGRESS}`]);
    });

    it('fires under the prize of the board, and numbers the next board on from the winners', async () => {
        await roster(80);
        await ctx.call('PATCH', '/settings', { winnersPerBoard: 30 });
        await newBoard();
        await ctx.skipWipe();
        await reveal(2);

        const first = await live();
        expect(first.board.cells.slice(0, 2).map((cell: { prizeTier: string }) => cell.prizeTier)).toEqual(['Special', 'Special']);

        const second = await newBoard();
        expect(second.json.board).toMatchObject({ number: 2, base: 2 });
        expect(second.json.round.winnerCount).toBe(2);
    });

    it('draws each prize on its own boards from board 1, never giving a winner of one prize another', async () => {
        await roster(35);
        await ctx.call('PATCH', '/settings', { winnersPerBoard: 30 });
        await ctx.call('PATCH', '/draws/stage', { prizeTier: 'Consolation' });
        await newBoard();
        await ctx.skipWipe();
        await reveal(30);
        const consolation = shownCodes(await ctx.call('GET', '/draws/live'));

        // The fourth prize has no board yet: New Board In makes its board 1, from the people left.
        const switched = await ctx.call('PATCH', '/draws/stage', { prizeTier: 'Fourth' });
        expect(switched.json.board).toBeNull();
        const fourth = await newBoard();
        expect(fourth.json.board).toMatchObject({ number: 1, base: 0 });
        expect(fourth.json.board.cells).toHaveLength(5);
        await ctx.skipWipe();
        await reveal(5);
        const state = await ctx.call('GET', '/draws/live');
        expect(state.json.board.cells.map((cell: { prizeTier: string }) => cell.prizeTier)).toEqual(Array(5).fill('Fourth'));
        expect(new Set([...consolation, ...shownCodes(state)]).size).toBe(35);
        expect(state.json.round.winnerCount).toBe(35);

        // Back on the consolation prize, its board is where it was, without its page.
        await ctx.call('POST', '/draws/boards');
        const back = await ctx.call('PATCH', '/draws/stage', { prizeTier: 'Consolation' });
        expect(back.json.board).toMatchObject({ number: 1, revealedCount: 30 });
        expect(back.json.stage.boardIntro).toBe(false);
    });

    it('lists every board of a prize with its winners so far, hidden until fired', async () => {
        await roster(80);
        await ctx.call('PATCH', '/settings', { winnersPerBoard: 30 });
        const results = async (prizeTier: string) => (await ctx.call('GET', `/draws/results?prizeTier=${prizeTier}`)).json;
        expect(await results('Consolation')).toEqual({ prizeTier: 'Consolation', roundNumber: null, boards: [] });

        await ctx.call('PATCH', '/draws/stage', { prizeTier: 'Consolation' });
        await newBoard();
        await ctx.skipWipe();
        await reveal(30);
        await newBoard();
        await ctx.skipWipe();
        await reveal(2);

        const sheet = await results('Consolation');
        expect(sheet.roundNumber).toBe(1);
        expect(sheet.boards.map((board: { number: number; revealedCount: number }) => [board.number, board.revealedCount])).toEqual([
            [1, 30],
            [2, 2],
        ]);
        expect(sheet.boards[1].cells.filter((cell: { code: string | null }) => cell.code)).toHaveLength(2);
        expect((await results('Fourth')).boards).toEqual([]);
        expect(statuses([await ctx.call('GET', '/draws/results'), await ctx.call('GET', '/draws/results?prizeTier=Nope')])).toEqual(Array(2).fill(`400:${ErrorCode.DTO_VALIDATION_ERROR}`));
    });

    it('never repeats a winner in a round with "no repeat", and boards shrink when the roster runs out', async () => {
        await roster(35);
        await ctx.call('PATCH', '/settings', { winnersPerBoard: 30 });
        await newBoard();
        await ctx.skipWipe();
        await reveal(30);
        const winners = shownCodes(await ctx.call('GET', '/draws/live'));
        expect((await live()).board.phase).toBe('Done');

        const next = await newBoard();
        expect(next.json.board.cells).toHaveLength(5);
        await ctx.skipWipe();
        await reveal(5);
        const more = shownCodes(await ctx.call('GET', '/draws/live'));
        expect(new Set([...winners, ...more]).size).toBe(35);

        expect((await newBoard()).json.board).toMatchObject({ phase: 'Empty', cells: [] });

        // Clearing the results starts a new round: everyone can win again.
        const reset = await ctx.call('POST', '/draws/rounds');
        expect(reset.json.round).toEqual({ number: 2, winnerCount: 0 });
        expect(reset.json.board).toMatchObject({ number: 1, base: 0 });
        expect(reset.json.stage.boardIntro).toBe(true);
        expect(reset.json.board.cells).toHaveLength(30);
    });

    it('rerolls fired cards: new winners hidden while rolling, shown when stopped, the absent never drawn again', async () => {
        await roster(32);
        await ctx.call('PATCH', '/settings', { winnersPerBoard: 30 });
        await newBoard();
        await ctx.skipWipe();
        await reveal(3);
        const before = await live();
        const [oldA, , oldC] = before.board.cells.map((cell: { code: string | null }) => cell.code);

        const rolling = await ctx.call('POST', '/draws/rerolls', { positions: [2, 0] });
        expect(rolling.status).toBe(201);
        expect(rolling.json.stage).toMatchObject({ rerollPhase: 'Rolling', rerollPositions: [0, 2] });
        expect(rolling.json.board.cells[0]).toMatchObject({ code: null, rerollCount: 1, prizeTier: 'Special' });
        expect(rolling.json.rerolls.map((reroll: { position: number; oldCode: string; newCode: null }) => [reroll.position, reroll.oldCode, reroll.newCode])).toEqual([
            [0, oldA, null],
            [2, oldC, null],
        ]);

        // Nothing else moves while it runs.
        expect(statuses([await newBoard(), await ctx.call('PATCH', '/draws/stage', { boardVisible: false }), await ctx.call('POST', '/draws/rerolls', { positions: [1] })])).toEqual(
            Array(3).fill(`409:${ErrorCode.DRAW_REROLL_IN_PROGRESS}`),
        );
        expect(statuses([await ctx.call('POST', '/draws/rerolls/finish')])).toEqual([`409:${ErrorCode.DRAW_REROLL_PHASE_INVALID}`]);

        const stopped = await ctx.call('POST', '/draws/rerolls/stop');
        expect(stopped.json.stage.rerollPhase).toBe('Stopping');
        const newCodes = [stopped.json.board.cells[0].code, stopped.json.board.cells[2].code];
        expect(newCodes.every((code: string | null) => code && code !== oldA && code !== oldC)).toBe(true);
        expect(stopped.json.rerolls.map((reroll: { newCode: string }) => reroll.newCode)).toEqual(newCodes);

        const finished = await ctx.call('POST', '/draws/rerolls/finish');
        expect(finished.json.stage).toMatchObject({ rerollPhase: null, rerollPositions: [] });

        // 32 people: 30 on the board, 2 rerolled out. Nobody is left for another reroll.
        expect(statuses([await ctx.call('POST', '/draws/rerolls', { positions: [1] })])).toEqual([`409:${ErrorCode.DRAW_NOT_ENOUGH_PARTICIPANTS}`]);
    });

    it('refuses rerolls of cards not fired or not on the board', async () => {
        await roster(40);
        await ctx.call('PATCH', '/settings', { winnersPerBoard: 30 });
        expect(statuses([await ctx.call('POST', '/draws/rerolls', { positions: [0] })])).toEqual([`404:${ErrorCode.DRAW_BOARD_NOT_FOUND}`]);

        await newBoard();
        expect(statuses([await ctx.call('POST', '/draws/rerolls', { positions: [0] }), await ctx.call('POST', '/draws/rerolls', { positions: [45] })])).toEqual([
            `409:${ErrorCode.DRAW_CELL_NOT_REVEALED}`,
            `404:${ErrorCode.DRAW_CELL_NOT_FOUND}`,
        ]);
        expect(
            statuses([
                await ctx.call('POST', '/draws/rerolls', { positions: [] }),
                await ctx.call('POST', '/draws/rerolls', { positions: [1, 1] }),
                await ctx.call('POST', '/draws/rerolls', { positions: [0, 1, 2, 3, 4, 5, 6, 7, 8] }),
                await ctx.call('POST', '/draws/rerolls', { positions: [50] }),
            ]),
        ).toEqual(Array(4).fill(`400:${ErrorCode.DTO_VALIDATION_ERROR}`));
    });

    it('fires while the key is held and beating, and stops when it is let go', async () => {
        await roster(40);
        await ctx.call('PATCH', '/settings', { winnersPerBoard: 30, firePerSecond: 20 });
        await newBoard();
        await ctx.skipWipe();

        expect((await ctx.call('POST', '/draws/hold', { holding: true })).json).toEqual({ holding: true });
        await new Promise((resolve) => setTimeout(resolve, 300));
        expect((await live()).holding).toBe(true);
        expect((await ctx.call('POST', '/draws/hold', { holding: false })).json).toEqual({ holding: false });

        const fired = (await live()).board.revealedCount;
        expect(fired).toBeGreaterThanOrEqual(3);
        await new Promise((resolve) => setTimeout(resolve, 200));
        expect((await live()).board.revealedCount).toBe(fired);
    });

    it('stops firing by itself when the beats stop', async () => {
        await roster(40);
        await ctx.call('PATCH', '/settings', { winnersPerBoard: 30, firePerSecond: 10 });
        await newBoard();
        await ctx.skipWipe();

        await ctx.call('POST', '/draws/hold', { holding: true });
        await new Promise((resolve) => setTimeout(resolve, 1300));
        const state = await live();
        expect(state.holding).toBe(false);
        expect(state.board.revealedCount).toBeLessThanOrEqual(11);
    });

    it('streams the live state to listeners and counts the displays', async () => {
        const controller = new AbortController();
        const response = await fetch(`${ctx.baseUrl}/api/v1/draws/events?client=display`, { signal: controller.signal });
        expect(response.headers.get('content-type')).toContain('text/event-stream');

        const reader = response.body!.getReader();
        const { value } = await reader.read();
        const text = new TextDecoder().decode(value);
        expect(text).toContain('event: live');

        await new Promise((resolve) => setTimeout(resolve, 100));
        expect((await live()).displaysConnected).toBe(1);

        controller.abort();
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect((await live()).displaysConnected).toBe(0);
    });
});
