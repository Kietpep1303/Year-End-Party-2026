import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsInt, Max, Min } from 'class-validator';

// Import constants.
import { SETTINGS_LIMITS } from '@libs/common/constants/settings.constants';

// Import enums.
import { BackgroundColor } from '@libs/common/enums/settings/backgroundColor.enum';
import { NameStyle } from '@libs/common/enums/settings/nameStyle.enum';

// Import decorators.
import { IsOptionalNonNull } from '@libs/common/decorators/isOptionalNonNull.decorator';

const [WINNERS_MIN, WINNERS_MAX] = SETTINGS_LIMITS.winnersPerBoard;
const [NUMBER_MIN, NUMBER_MAX] = SETTINGS_LIMITS.number;
const [FIRE_MIN, FIRE_MAX] = SETTINGS_LIMITS.firePerSecond;
const [DELAY_MIN, DELAY_MAX] = SETTINGS_LIMITS.nameDelaySeconds;
const [DARKNESS_MIN, DARKNESS_MAX] = SETTINGS_LIMITS.darknessPercent;

// Only the fields sent change. minNumber must not end up above maxNumber.
export class UpdateSettingsRequestDto {
    @ApiPropertyOptional({ example: 50, minimum: WINNERS_MIN, maximum: WINNERS_MAX, description: 'Cards on each new board.' })
    @IsOptionalNonNull()
    @IsInt()
    @Min(WINNERS_MIN)
    @Max(WINNERS_MAX)
    winnersPerBoard?: number;

    @ApiPropertyOptional({ example: 0, minimum: NUMBER_MIN, maximum: NUMBER_MAX, description: 'Lowest number drawn while the roster is empty.' })
    @IsOptionalNonNull()
    @IsInt()
    @Min(NUMBER_MIN)
    @Max(NUMBER_MAX)
    minNumber?: number;

    @ApiPropertyOptional({ example: 999999, minimum: NUMBER_MIN, maximum: NUMBER_MAX, description: 'Highest number drawn while the roster is empty.' })
    @IsOptionalNonNull()
    @IsInt()
    @Min(NUMBER_MIN)
    @Max(NUMBER_MAX)
    maxNumber?: number;

    @ApiPropertyOptional({ example: true, description: 'Nobody wins twice in one round.' })
    @IsOptionalNonNull()
    @IsBoolean()
    noRepeat?: boolean;

    @ApiPropertyOptional({ example: 5, minimum: FIRE_MIN, maximum: FIRE_MAX, description: 'Cards fired per second while the fire key is held.' })
    @IsOptionalNonNull()
    @IsInt()
    @Min(FIRE_MIN)
    @Max(FIRE_MAX)
    firePerSecond?: number;

    @ApiPropertyOptional({ example: 1, minimum: DELAY_MIN, maximum: DELAY_MAX, description: 'Seconds between a code stopping and its name coming in.' })
    @IsOptionalNonNull()
    @IsInt()
    @Min(DELAY_MIN)
    @Max(DELAY_MAX)
    nameDelaySeconds?: number;

    @ApiPropertyOptional({ enum: NameStyle, enumName: 'NameStyle', example: NameStyle.Stamp })
    @IsOptionalNonNull()
    @IsEnum(NameStyle)
    nameStyle?: NameStyle;

    @ApiPropertyOptional({ enum: BackgroundColor, enumName: 'BackgroundColor', example: BackgroundColor.Red, description: "The colour of the display's background." })
    @IsOptionalNonNull()
    @IsEnum(BackgroundColor)
    backgroundColor?: BackgroundColor;

    @ApiPropertyOptional({ example: 22, minimum: DARKNESS_MIN, maximum: DARKNESS_MAX, description: 'How much the red background is darkened, in percent.' })
    @IsOptionalNonNull()
    @IsInt()
    @Min(DARKNESS_MIN)
    @Max(DARKNESS_MAX)
    darknessPercent?: number;

    @ApiPropertyOptional({ example: true })
    @IsOptionalNonNull()
    @IsBoolean()
    sound?: boolean;

    @ApiPropertyOptional({ example: true })
    @IsOptionalNonNull()
    @IsBoolean()
    fireworks?: boolean;
}
