import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';

// Import entities.
import { DrawSettingsEntity } from '@src/settings/entities/drawSettings.entity';

// The settings table has exactly one row (CHK_draw_settings_single_row).
const SETTINGS_ID = 1;

export type DrawSettingsPatch = Partial<Omit<DrawSettingsEntity, 'id' | 'updatedAt'>>;

@Injectable()
export class SettingsRepository {
    constructor(@InjectRepository(DrawSettingsEntity) private readonly settingsRepository: Repository<DrawSettingsEntity>) {}

    // --- DRY methods ---
    private getRepository(manager?: EntityManager): Repository<DrawSettingsEntity> {
        return manager ? manager.getRepository(DrawSettingsEntity) : this.settingsRepository;
    }

    // --- Write methods ---
    async updateSettings(patch: DrawSettingsPatch, manager: EntityManager): Promise<void> {
        await manager.update(DrawSettingsEntity, { id: SETTINGS_ID }, patch);
    }

    // --- Lock methods ---
    async lockSettings(manager: EntityManager): Promise<void> {
        await manager.createQueryBuilder(DrawSettingsEntity, 'settings').select('settings.id').where('settings.id = :id', { id: SETTINGS_ID }).setLock('pessimistic_write').getOne();
    }

    // --- Read methods ---
    // The migration makes the row, and a trigger stops it being deleted.
    async getSettings(manager?: EntityManager): Promise<DrawSettingsEntity> {
        return await this.getRepository(manager).findOneOrFail({ where: { id: SETTINGS_ID } });
    }
}
