import { DrawBoardPhase } from '@libs/common/enums/draws/draws.enum';
import { boardPhase } from '@src/draws/utils/drawBoard.util';

describe('drawBoard.util', () => {
    describe('boardPhase', () => {
        const at = new Date();

        it('follows the revealed cards', () => {
            expect(boardPhase([])).toBe(DrawBoardPhase.Empty);
            expect(boardPhase([{ revealedAt: null }, { revealedAt: null }])).toBe(DrawBoardPhase.Idle);
            expect(boardPhase([{ revealedAt: at }, { revealedAt: null }])).toBe(DrawBoardPhase.Running);
            expect(boardPhase([{ revealedAt: at }, { revealedAt: at }])).toBe(DrawBoardPhase.Done);
        });
    });
});
