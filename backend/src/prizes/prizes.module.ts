import { Module } from '@nestjs/common';

// Import modules.
import { PostgresModule } from '@libs/services/postgres.module';

// Import entities.
import { PrizesEntity } from '@src/prizes/entities/prizes.entity';

// Import controllers.
import { PrizesController } from '@src/prizes/controllers/prizes.controller';

// Import repositories.
import { PrizesRepository } from '@src/prizes/repositories/prizes.repository';

// Import services.
import { PrizesService } from '@src/prizes/services/prizes.service';

@Module({
    imports: [PostgresModule.forFeature([PrizesEntity])],
    controllers: [PrizesController],
    providers: [PrizesRepository, PrizesService],
    exports: [PrizesRepository],
})
export class PrizesModule {}
