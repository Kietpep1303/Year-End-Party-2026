import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

// Import entities.
import { PrizesEntity } from '@src/prizes/entities/prizes.entity';

// Import enums.
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

@Injectable()
export class PrizesRepository {
    constructor(@InjectRepository(PrizesEntity) private readonly prizesRepository: Repository<PrizesEntity>) {}

    // --- DRY methods ---
    private getRepository(manager?: EntityManager): Repository<PrizesEntity> {
        return manager ? manager.getRepository(PrizesEntity) : this.prizesRepository;
    }

    // --- Write methods ---
    async updatePrize(tier: PrizeTier, patch: Pick<PrizesEntity, 'name'>, manager: EntityManager): Promise<void> {
        await manager.update(PrizesEntity, { tier }, patch);
    }

    // --- Lock methods ---
    // Lock a bare prize row. Returns false when the tier has no row (never, after the migration).
    async lockPrizeByTier(tier: PrizeTier, manager: EntityManager): Promise<boolean> {
        const row = await manager.createQueryBuilder(PrizesEntity, 'prize').select('prize.tier').where('prize.tier = :tier', { tier }).setLock('pessimistic_write').getOne();
        return !!row;
    }

    // --- Read methods ---
    async getPrizeByTier(tier: PrizeTier, manager?: EntityManager): Promise<PrizesEntity | null> {
        return await this.getRepository(manager).findOne({ where: { tier } });
    }

    // The six tiers, from the top.
    async getAllPrizes(manager?: EntityManager): Promise<PrizesEntity[]> {
        return await this.getRepository(manager).find({ order: { sortOrder: 'ASC' } });
    }
}
