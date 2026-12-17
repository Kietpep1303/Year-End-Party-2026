// Import entities.
import { DrawSettingsEntity } from '@src/settings/entities/drawSettings.entity';

// Import dtos.
import { SettingsResponseDto } from '@src/settings/dto/settingsResponse.dto';

export class SettingsMapper {
    static toResponseDto(settings: DrawSettingsEntity): SettingsResponseDto {
        const dto = new SettingsResponseDto();
        dto.winnersPerBoard = settings.winnersPerBoard;
        dto.minNumber = settings.minNumber;
        dto.maxNumber = settings.maxNumber;
        dto.noRepeat = settings.noRepeat;
        dto.firePerSecond = settings.firePerSecond;
        dto.nameDelaySeconds = settings.nameDelaySeconds;
        dto.nameStyle = settings.nameStyle;
        dto.backgroundColor = settings.backgroundColor;
        dto.darknessPercent = settings.darknessPercent;
        dto.sound = settings.sound;
        dto.fireworks = settings.fireworks;
        dto.updatedAt = settings.updatedAt;
        return dto;
    }
}
