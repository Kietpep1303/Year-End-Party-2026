import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, Repository } from 'typeorm';

// Import entities.
import { DrawRoundsEntity } from '@src/draws/entities/drawRounds.entity';

@Injectable()
export class DrawRoundsRepository {
    constructor(@InjectRepository(DrawRoundsEntity) private readonly drawRoundsRepository: Repository<DrawRoundsEntity>) {}

    // --- DRY methods ---
    private getRepository(manager?: EntityManager): Repository<DrawRoundsEntity> {
        return manager ? manager.getRepository(DrawRoundsEntity) : this.drawRoundsRepository;
    }

    // --- Write methods ---
    // Open the round after the last one. The caller holds the stage lock and has ended the open round.
    async createRound(manager: EntityManager): Promise<DrawRoundsEntity> {
        const last = await manager.getRepository(DrawRoundsEntity).findOne({ where: {}, order: { number: 'DESC' } });
        return await manager.save(DrawRoundsEntity, manager.create(DrawRoundsEntity, { number: (last?.number ?? 0) + 1 }));
    }

    async endRound(id: string, manager: EntityManager): Promise<void> {
        await manager.update(DrawRoundsEntity, { id }, { endedAt: new Date() });
    }

    // --- Read methods ---
    async getOpenRound(manager?: EntityManager): Promise<DrawRoundsEntity | null> {
        return await this.getRepository(manager).findOne({ where: { endedAt: IsNull() } });
    }
}
