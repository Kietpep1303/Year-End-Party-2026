import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

// Import entities.
import { DrawRerollsEntity } from '@src/draws/entities/drawRerolls.entity';
import { DrawBoardsEntity } from '@src/draws/entities/drawBoards.entity';

export type CreateDrawRerollData = Omit<DrawRerollsEntity, 'id' | 'createdAt'>;

@Injectable()
export class DrawRerollsRepository {
    constructor(@InjectRepository(DrawRerollsEntity) private readonly drawRerollsRepository: Repository<DrawRerollsEntity>) {}

    // --- DRY methods ---
    private getRepository(manager?: EntityManager): Repository<DrawRerollsEntity> {
        return manager ? manager.getRepository(DrawRerollsEntity) : this.drawRerollsRepository;
    }

    // --- Write methods ---
    async createRerolls(rerolls: CreateDrawRerollData[], manager: EntityManager): Promise<void> {
        if (rerolls.length) await manager.insert(DrawRerollsEntity, rerolls);
    }

    // --- Read methods ---
    // The rerolls of a board, oldest first.
    async getRerollsOfBoard(boardId: string, manager?: EntityManager): Promise<DrawRerollsEntity[]> {
        return await this.getRepository(manager).find({ where: { boardId }, order: { createdAt: 'ASC', id: 'ASC' } });
    }

    // Everyone rerolled out of a round: they did not come up, so they are not drawn again in it.
    async getRerolledOutOfRound(roundId: string, manager?: EntityManager): Promise<{ participantId: string | null; numberValue: number | null }[]> {
        const rows = await this.getRepository(manager)
            .createQueryBuilder('reroll')
            .select(['reroll.oldParticipantId', 'reroll.oldNumberValue'])
            .innerJoin(DrawBoardsEntity, 'board', 'board.id = reroll.boardId')
            .where('board.roundId = :roundId', { roundId })
            .getMany();
        return rows.map((row) => ({ participantId: row.oldParticipantId, numberValue: row.oldNumberValue }));
    }
}
