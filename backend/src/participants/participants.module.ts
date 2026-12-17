import { Module } from '@nestjs/common';

// Import modules.
import { PostgresModule } from '@libs/services/postgres.module';

// Import entities.
import { ParticipantsEntity } from '@src/participants/entities/participants.entity';

// Import controllers.
import { ParticipantsController } from '@src/participants/controllers/participants.controller';

// Import repositories.
import { ParticipantsRepository } from '@src/participants/repositories/participants.repository';

// Import services.
import { ParticipantsService } from '@src/participants/services/participants.service';

@Module({
    imports: [PostgresModule.forFeature([ParticipantsEntity])],
    controllers: [ParticipantsController],
    providers: [ParticipantsRepository, ParticipantsService],
    exports: [ParticipantsRepository],
})
export class ParticipantsModule {}
