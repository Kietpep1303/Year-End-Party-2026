import { Module } from '@nestjs/common';

// Import modules.
import { PostgresModule } from '@libs/services/postgres.module';
import { ParticipantsModule } from '@src/participants/participants.module';
import { PrizesModule } from '@src/prizes/prizes.module';
import { SettingsModule } from '@src/settings/settings.module';

// Import entities.
import { DrawRoundsEntity } from '@src/draws/entities/drawRounds.entity';
import { DrawBoardsEntity } from '@src/draws/entities/drawBoards.entity';
import { DrawCellsEntity } from '@src/draws/entities/drawCells.entity';
import { DrawRerollsEntity } from '@src/draws/entities/drawRerolls.entity';
import { DrawStageEntity } from '@src/draws/entities/drawStage.entity';

// Import controllers.
import { DrawsController } from '@src/draws/controllers/draws.controller';

// Import repositories.
import { DrawRoundsRepository } from '@src/draws/repositories/drawRounds.repository';
import { DrawBoardsRepository } from '@src/draws/repositories/drawBoards.repository';
import { DrawCellsRepository } from '@src/draws/repositories/drawCells.repository';
import { DrawRerollsRepository } from '@src/draws/repositories/drawRerolls.repository';
import { DrawStageRepository } from '@src/draws/repositories/drawStage.repository';

// Import services.
import { DrawsService } from '@src/draws/services/draws.service';
import { DrawHoldService } from '@src/draws/services/drawHold.service';
import { DrawLiveStateService } from '@src/draws/services/drawLiveState.service';

@Module({
    imports: [PostgresModule.forFeature([DrawRoundsEntity, DrawBoardsEntity, DrawCellsEntity, DrawRerollsEntity, DrawStageEntity]), ParticipantsModule, PrizesModule, SettingsModule],
    controllers: [DrawsController],
    providers: [DrawRoundsRepository, DrawBoardsRepository, DrawCellsRepository, DrawRerollsRepository, DrawStageRepository, DrawsService, DrawHoldService, DrawLiveStateService],
})
export class DrawsModule {}
