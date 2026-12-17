import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

// Import repositories.
import { SettingsRepository } from '@src/settings/repositories/settings.repository';

// Import services.
import { DrawsService } from '@src/draws/services/draws.service';
import { DrawLiveStateService } from '@src/draws/services/drawLiveState.service';

// Import dtos.
import { HoldFireRequestDto } from '@src/draws/dto/drawsRequest.dto';
import { HoldFireResponseDto } from '@src/draws/dto/drawsResponse.dto';

// Import constants.
import { HOLD_BEAT_TIMEOUT_MS } from '@libs/common/constants/draws.constants';

// Import error exceptions.
import { HandleServiceError } from '@libs/common/decorators/handleServiceError.decorator';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

// The fire key: while the control screen holds it (and keeps beating), one card is fired at once, then one every 1 / firePerSecond s.
// The timer runs here, not on the control screen, so a slow network cannot fire cards in bursts.
@Injectable()
export class DrawHoldService implements OnModuleDestroy {
    private readonly logger = new Logger(DrawHoldService.name);
    private timer: NodeJS.Timeout | null = null;
    private lastBeatAt = 0;
    private isFiring = false;

    constructor(
        private readonly drawsService: DrawsService,
        private readonly drawLiveStateService: DrawLiveStateService,
        private readonly settingsRepository: SettingsRepository,
    ) {}

    onModuleDestroy(): void {
        this.stop();
    }

    // --- DRY methods ---
    private async start(): Promise<void> {
        const { firePerSecond } = await this.settingsRepository.getSettings();
        if (this.timer) return;

        this.timer = setInterval(() => void this.fireOnce(), 1000 / firePerSecond);
        this.drawLiveStateService.setHolding(true);
        void this.fireOnce();
    }

    private stop(): void {
        if (!this.timer) return;
        clearInterval(this.timer);
        this.timer = null;
        this.drawLiveStateService.setHolding(false);
    }

    // One shot. Skipped while the last one is still being saved; firing stops when the beats stop or a shot fails.
    private async fireOnce(): Promise<void> {
        if (Date.now() - this.lastBeatAt > HOLD_BEAT_TIMEOUT_MS) return this.stop();
        if (this.isFiring) return;

        this.isFiring = true;
        try {
            await this.drawsService.revealNextCell();
        } catch (error) {
            this.logger.error(error instanceof Error ? error.message : String(error));
            this.stop();
        } finally {
            this.isFiring = false;
        }
    }

    // --- Service methods ---
    @HandleServiceError(ErrorCode.HOLD_FIRE_SERVICE)
    async holdFire(dto: HoldFireRequestDto): Promise<HoldFireResponseDto> {
        if (!dto.holding) {
            this.stop();
            return { holding: false };
        }

        this.lastBeatAt = Date.now();
        if (!this.timer) await this.start();
        return { holding: true };
    }
}
