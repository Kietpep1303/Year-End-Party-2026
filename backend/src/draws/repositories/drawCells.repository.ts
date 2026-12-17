import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

// Import entities.
import { DrawCellsEntity } from '@src/draws/entities/drawCells.entity';
import { DrawBoardsEntity } from '@src/draws/entities/drawBoards.entity';

// Import enums.
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// Import utils.
import { DrawWinner } from '@src/draws/utils/drawPicker.util';

@Injectable()
export class DrawCellsRepository {
    constructor(@InjectRepository(DrawCellsEntity) private readonly drawCellsRepository: Repository<DrawCellsEntity>) {}

    // --- DRY methods ---
    private getRepository(manager?: EntityManager): Repository<DrawCellsEntity> {
        return manager ? manager.getRepository(DrawCellsEntity) : this.drawCellsRepository;
    }

    // --- Write methods ---
    // One cell per winner, at positions 0, 1, 2, ...
    async createCells(boardId: string, winners: DrawWinner[], manager: EntityManager): Promise<void> {
        if (winners.length)
            await manager.insert(
                DrawCellsEntity,
                winners.map((winner, position) => ({ ...winner, boardId, position })),
            );
    }

    async revealCell(id: string, prizeTier: PrizeTier, manager: EntityManager): Promise<void> {
        await manager.update(DrawCellsEntity, { id }, { revealedAt: new Date(), prizeTier });
    }

    // Give a revealed card to its new winner (a reroll). It stays revealed, with the tier it was fired under.
    async replaceWinner(id: string, winner: DrawWinner, manager: EntityManager): Promise<void> {
        await manager
            .createQueryBuilder()
            .update(DrawCellsEntity)
            .set({ ...winner, rerollCount: () => 'reroll_count + 1' })
            .where({ id })
            .execute();
    }

    // --- Lock methods ---
    // Lock the first card of the board not fired yet, and return it; null when every card is fired.
    async lockNextUnrevealedCell(boardId: string, manager: EntityManager): Promise<DrawCellsEntity | null> {
        return await manager
            .createQueryBuilder(DrawCellsEntity, 'cell')
            .where('cell.boardId = :boardId AND cell.revealedAt IS NULL', { boardId })
            .orderBy('cell.position', 'ASC')
            .limit(1)
            .setLock('pessimistic_write')
            .getOne();
    }

    // Lock the cards at these positions, in position order, and return them.
    async lockCellsAtPositions(boardId: string, positions: number[], manager: EntityManager): Promise<DrawCellsEntity[]> {
        return await manager
            .createQueryBuilder(DrawCellsEntity, 'cell')
            .where('cell.boardId = :boardId AND cell.position IN (:...positions)', { boardId, positions })
            .orderBy('cell.position', 'ASC')
            .setLock('pessimistic_write')
            .getMany();
    }

    // --- Read methods ---
    async getCellsOfBoard(boardId: string, manager?: EntityManager): Promise<DrawCellsEntity[]> {
        return await this.getRepository(manager).find({ where: { boardId }, order: { position: 'ASC' } });
    }

    // The winners of a round so far: every card fired, on any of its boards.
    async getRevealedWinnersOfRound(roundId: string, manager?: EntityManager): Promise<Pick<DrawCellsEntity, 'participantId' | 'numberValue'>[]> {
        return await this.getRepository(manager)
            .createQueryBuilder('cell')
            .select(['cell.participantId', 'cell.numberValue'])
            .innerJoin(DrawBoardsEntity, 'board', 'board.id = cell.boardId')
            .where('board.roundId = :roundId AND cell.revealedAt IS NOT NULL', { roundId })
            .getMany();
    }
}
