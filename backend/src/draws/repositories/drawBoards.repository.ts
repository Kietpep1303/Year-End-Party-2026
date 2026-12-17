import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

// Import entities.
import { DrawBoardsEntity } from '@src/draws/entities/drawBoards.entity';

export type CreateDrawBoardData = Pick<DrawBoardsEntity, 'roundId' | 'number' | 'base'>;

@Injectable()
export class DrawBoardsRepository {
    constructor(@InjectRepository(DrawBoardsEntity) private readonly drawBoardsRepository: Repository<DrawBoardsEntity>) {}

    // --- DRY methods ---
    private getRepository(manager?: EntityManager): Repository<DrawBoardsEntity> {
        return manager ? manager.getRepository(DrawBoardsEntity) : this.drawBoardsRepository;
    }

    // --- Write methods ---
    async createBoard(data: CreateDrawBoardData, manager: EntityManager): Promise<DrawBoardsEntity> {
        return await manager.save(DrawBoardsEntity, manager.create(DrawBoardsEntity, data));
    }

    // --- Read methods ---
    // The newest board of a round: the one on the display while the round is open.
    async getLatestBoardOfRound(roundId: string, manager?: EntityManager): Promise<DrawBoardsEntity | null> {
        return await this.getRepository(manager).findOne({ where: { roundId }, order: { number: 'DESC' } });
    }
}
