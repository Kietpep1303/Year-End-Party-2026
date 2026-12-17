import { HttpStatus, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

// Import repositories.
import { DrawSettingsPatch, SettingsRepository } from '@src/settings/repositories/settings.repository';

// Import services.
import { LiveEventsService } from '@libs/services/liveEvents.module';

// Import dtos.
import { UpdateSettingsRequestDto } from '@src/settings/dto/settingsRequest.dto';
import { SettingsResponseDto } from '@src/settings/dto/settingsResponse.dto';

// Import mappers.
import { SettingsMapper } from '@src/settings/mappers/settings.mapper';

// Import constants.
import { DEFAULT_DRAW_SETTINGS } from '@libs/common/constants/settings.constants';

// Import error exceptions.
import { CustomException } from '@libs/common/error-exceptions/customException';
import { HandleServiceError } from '@libs/common/decorators/handleServiceError.decorator';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

// Settings are set field by field with no version check: each field sent is an absolute value, so a stale screen can only overwrite the
// fields it sends, which is what its user asked for. The one rule across fields (min <= max) is checked under the row lock.
@Injectable()
export class SettingsService {
    constructor(
        private readonly settingsRepository: SettingsRepository,
        private readonly liveEventsService: LiveEventsService,
        private readonly dataSource: DataSource,
    ) {}

    // --- DRY methods ---
    // Lock the row, re-read it, check the result of the patch, write it.
    private async applyPatch(patch: DrawSettingsPatch): Promise<SettingsResponseDto> {
        const settings = await this.dataSource.transaction(async (transactionManager) => {
            await this.settingsRepository.lockSettings(transactionManager);
            const current = await this.settingsRepository.getSettings(transactionManager);

            const minNumber = patch.minNumber ?? current.minNumber;
            const maxNumber = patch.maxNumber ?? current.maxNumber;
            if (minNumber > maxNumber) {
                throw new CustomException(HttpStatus.BAD_REQUEST, ErrorCode.SETTINGS_NUMBER_RANGE_INVALID, 'The lowest number must not be above the highest.', { minNumber, maxNumber });
            }

            await this.settingsRepository.updateSettings(patch, transactionManager);
            return await this.settingsRepository.getSettings(transactionManager);
        });

        this.liveEventsService.notifyChanged();
        return SettingsMapper.toResponseDto(settings);
    }

    // --- Service methods ---
    @HandleServiceError(ErrorCode.GET_SETTINGS_SERVICE)
    async getSettings(): Promise<SettingsResponseDto> {
        return SettingsMapper.toResponseDto(await this.settingsRepository.getSettings());
    }

    @HandleServiceError(ErrorCode.EDIT_SETTINGS_SERVICE)
    async updateSettings(dto: UpdateSettingsRequestDto): Promise<SettingsResponseDto> {
        return await this.applyPatch(dto);
    }

    @HandleServiceError(ErrorCode.RESET_SETTINGS_SERVICE)
    async resetSettings(): Promise<SettingsResponseDto> {
        return await this.applyPatch(DEFAULT_DRAW_SETTINGS);
    }
}
