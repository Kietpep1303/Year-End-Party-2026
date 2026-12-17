import { Module } from '@nestjs/common';

// Import support modules.
import { PostgresModule } from '@libs/services/postgres.module';
import { LiveEventsModule } from '@libs/services/liveEvents.module';

// Import modules.
import { ParticipantsModule } from './participants/participants.module';
import { PrizesModule } from './prizes/prizes.module';
import { SettingsModule } from './settings/settings.module';
import { DrawsModule } from './draws/draws.module';

@Module({
    imports: [PostgresModule.forRoot(), LiveEventsModule, ParticipantsModule, PrizesModule, SettingsModule, DrawsModule],
    controllers: [],
    providers: [],
})
export class AppModule {}
