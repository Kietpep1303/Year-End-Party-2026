import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

// Import entities.
import { DrawStageEntity } from '@src/draws/entities/drawStage.entity';

// The stage table has exactly one row (CHK_stage_single_row).
const STAGE_ID = 1;

export type DrawStagePatch = Partial<Omit<DrawStageEntity, 'id' | 'updatedAt'>>;

@Injectable()
export class DrawStageRepository {
    constructor(@InjectRepository(DrawStageEntity) private readonly drawStageRepository: Repository<DrawStageEntity>) {}

    // --- DRY methods ---
    private getRepository(manager?: EntityManager): Repository<DrawStageEntity> {
        return manager ? manager.getRepository(DrawStageEntity) : this.drawStageRepository;
    }

    // --- Write methods ---
    async updateStage(patch: DrawStagePatch, manager: EntityManager): Promise<void> {
        await manager.update(DrawStageEntity, { id: STAGE_ID }, patch);
    }

    // --- Lock methods ---
    // The draw's lock: every write of the draws module takes it first (then round -> board -> cells, by position).
    async lockStage(manager: EntityManager): Promise<void> {
        await manager.createQueryBuilder(DrawStageEntity, 'stage').select('stage.id').where('stage.id = :id', { id: STAGE_ID }).setLock('pessimistic_write').getOne();
    }

    // --- Read methods ---
    // The migration makes the row, and a trigger stops it being deleted.
    async getStage(manager?: EntityManager): Promise<DrawStageEntity> {
        return await this.getRepository(manager).findOneOrFail({ where: { id: STAGE_ID } });
    }
}
