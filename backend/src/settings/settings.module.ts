import { Module } from '@nestjs/common';

// Import modules.
import { PostgresModule } from '@libs/services/postgres.module';

// Import entities.
import { DrawSettingsEntity } from '@src/settings/entities/drawSettings.entity';

// Import controllers.
import { SettingsController } from '@src/settings/controllers/settings.controller';

// Import repositories.
import { SettingsRepository } from '@src/settings/repositories/settings.repository';

// Import services.
import { SettingsService } from '@src/settings/services/settings.service';

@Module({
    imports: [PostgresModule.forFeature([DrawSettingsEntity])],
    controllers: [SettingsController],
    providers: [SettingsRepository, SettingsService],
    exports: [SettingsRepository],
})
export class SettingsModule {}
