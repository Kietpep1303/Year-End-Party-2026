// Import entities.
import { DrawCellsEntity } from '@src/draws/entities/drawCells.entity';

// Import enums.
import { DrawBoardPhase } from '@libs/common/enums/draws/draws.enum';

export function countRevealed(cells: readonly Pick<DrawCellsEntity, 'revealedAt'>[]): number {
    return cells.filter((cell) => cell.revealedAt !== null).length;
}

export function boardPhase(cells: readonly Pick<DrawCellsEntity, 'revealedAt'>[]): DrawBoardPhase {
    const revealed = countRevealed(cells);
    if (!cells.length) return DrawBoardPhase.Empty;
    if (!revealed) return DrawBoardPhase.Idle;
    return revealed < cells.length ? DrawBoardPhase.Running : DrawBoardPhase.Done;
}
