import { ApiProperty } from '@nestjs/swagger';

// Import enums.
import { BackgroundColor } from '@libs/common/enums/settings/backgroundColor.enum';
import { NameStyle } from '@libs/common/enums/settings/nameStyle.enum';

export class SettingsResponseDto {
    @ApiProperty({ example: 50 })
    winnersPerBoard: number;

    @ApiProperty({ example: 0 })
    minNumber: number;

    @ApiProperty({ example: 999999 })
    maxNumber: number;

    @ApiProperty({ example: true })
    noRepeat: boolean;

    @ApiProperty({ example: 5 })
    firePerSecond: number;

    @ApiProperty({ example: 1 })
    nameDelaySeconds: number;

    @ApiProperty({ enum: NameStyle, enumName: 'NameStyle', example: NameStyle.Stamp })
    nameStyle: NameStyle;

    @ApiProperty({ enum: BackgroundColor, enumName: 'BackgroundColor', example: BackgroundColor.Red })
    backgroundColor: BackgroundColor;

    @ApiProperty({ example: 22 })
    darknessPercent: number;

    @ApiProperty({ example: true })
    sound: boolean;

    @ApiProperty({ example: true })
    fireworks: boolean;

    @ApiProperty()
    updatedAt: Date;
}
