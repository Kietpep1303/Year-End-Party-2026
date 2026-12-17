// Import entities.
import { DrawBoardsEntity } from '@src/draws/entities/drawBoards.entity';
import { DrawCellsEntity } from '@src/draws/entities/drawCells.entity';
import { DrawRerollsEntity } from '@src/draws/entities/drawRerolls.entity';
import { DrawStageEntity } from '@src/draws/entities/drawStage.entity';

// Import dtos.
import { DrawBoardResponseDto, DrawCellResponseDto, DrawRerollResponseDto, DrawStageResponseDto } from '@src/draws/dto/drawsResponse.dto';

// Import enums.
import { DrawRerollPhase } from '@libs/common/enums/draws/draws.enum';

// Import utils.
import { boardPhase, countRevealed } from '@src/draws/utils/drawBoard.util';

// The positions whose winner the screens may not see yet: the cards of a reroll that is still rolling.
export function rollingPositions(stage: DrawStageEntity): Set<number> {
    return new Set(stage.rerollPhase === DrawRerollPhase.Rolling ? stage.rerollPositions : []);
}

export class DrawsMapper {
    static toCellResponseDto(cell: DrawCellsEntity, rolling: Set<number>): DrawCellResponseDto {
        const isShown = cell.revealedAt !== null && !rolling.has(cell.position);
        const dto = new DrawCellResponseDto();
        dto.position = cell.position;
        dto.codeLength = cell.code.length;
        dto.code = isShown ? cell.code : null;
        dto.name = isShown ? cell.name : null;
        dto.revealedAt = cell.revealedAt;
        dto.prizeTier = cell.prizeTier;
        dto.rerollCount = cell.rerollCount;
        return dto;
    }

    static toBoardResponseDto(board: DrawBoardsEntity, cells: DrawCellsEntity[], rolling: Set<number>): DrawBoardResponseDto {
        const dto = new DrawBoardResponseDto();
        dto.id = board.id;
        dto.number = board.number;
        dto.base = board.base;
        dto.phase = boardPhase(cells);
        dto.revealedCount = countRevealed(cells);
        dto.cells = cells.map((cell) => DrawsMapper.toCellResponseDto(cell, rolling));
        return dto;
    }

    static toStageResponseDto(stage: DrawStageEntity): DrawStageResponseDto {
        const dto = new DrawStageResponseDto();
        dto.headerVisible = stage.headerVisible;
        dto.boardVisible = stage.boardVisible;
        dto.boardIntro = stage.boardIntro;
        dto.prizeTier = stage.prizeTier;
        dto.rerollPhase = stage.rerollPhase;
        dto.rerollPositions = stage.rerollPositions;
        dto.boardShownAt = stage.boardShownAt;
        dto.showCue = stage.showCue;
        dto.showCueAt = stage.showCueAt;
        dto.showPaused = stage.showPaused;
        return dto;
    }

    // `isHidden`: the reroll is the latest of a card that is still rolling.
    static toRerollResponseDto(reroll: DrawRerollsEntity, isHidden: boolean): DrawRerollResponseDto {
        const dto = new DrawRerollResponseDto();
        dto.id = reroll.id;
        dto.position = reroll.position;
        dto.oldCode = reroll.oldCode;
        dto.oldName = reroll.oldName;
        dto.newCode = isHidden ? null : reroll.newCode;
        dto.newName = isHidden ? null : reroll.newName;
        dto.createdAt = reroll.createdAt;
        return dto;
    }

    // Rerolls oldest first; the latest one of each rolling card hides its new winner.
    static toRerollResponseDtos(rerolls: DrawRerollsEntity[], rolling: Set<number>): DrawRerollResponseDto[] {
        const latestByPosition = new Map(rerolls.map((reroll) => [reroll.position, reroll.id]));
        return rerolls.map((reroll) => DrawsMapper.toRerollResponseDto(reroll, rolling.has(reroll.position) && latestByPosition.get(reroll.position) === reroll.id));
    }
}
