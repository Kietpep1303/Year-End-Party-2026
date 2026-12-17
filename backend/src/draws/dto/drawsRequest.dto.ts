import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsBoolean, IsEnum, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

// Import constants.
import { BOARD_CELLS_MAX, REROLL_CELLS_MAX } from '@libs/common/constants/draws.constants';

// Import enums.
import { DrawShowCue } from '@libs/common/enums/draws/draws.enum';
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// Import decorators.
import { IsOptionalNonNull } from '@libs/common/decorators/isOptionalNonNull.decorator';

export class UpdateStageRequestDto {
    @ApiPropertyOptional({ example: true, description: 'Header (logo, prize, LUCKY DRAW) in or out.' })
    @IsOptionalNonNull()
    @IsBoolean()
    headerVisible?: boolean;

    @ApiPropertyOptional({ example: true, description: 'Board in or out. Not while a reroll runs.' })
    @IsOptionalNonNull()
    @IsBoolean()
    boardVisible?: boolean;

    @ApiPropertyOptional({
        example: false,
        description: 'The page before the board ("BẢNG 02 · 50 NGƯỜI TRÚNG") up, or down (the board comes in, New Board Out). Not while a reroll runs.',
    })
    @IsOptionalNonNull()
    @IsBoolean()
    boardIntro?: boolean;

    @ApiPropertyOptional({
        enum: PrizeTier,
        enumName: 'PrizeTier',
        example: PrizeTier.First,
        description: 'The prize on the display: its newest board comes on screen (none yet: no board), and the cards fired win it.',
    })
    @IsOptionalNonNull()
    @IsEnum(PrizeTier)
    prizeTier?: PrizeTier;

    @ApiPropertyOptional({
        enum: DrawShowCue,
        enumName: 'DrawShowCue',
        example: DrawShowCue.Logo,
        description: 'Start a scene on the display from its beginning (the same one again replays it). Only Board while a reroll runs.',
    })
    @IsOptionalNonNull()
    @IsEnum(DrawShowCue)
    showCue?: DrawShowCue;

    @ApiPropertyOptional({ example: false, description: 'Hold the scene on its frame, or let it run on. Starting a scene lets it run.' })
    @IsOptionalNonNull()
    @IsBoolean()
    showPaused?: boolean;
}

export class HoldFireRequestDto {
    @ApiProperty({
        example: true,
        description: 'true while the fire key is down, sent again every 250 ms as a beat (firing stops by itself 900 ms after the last beat); false when it is let go.',
    })
    @IsBoolean()
    holding: boolean;
}

export class CreateRerollRequestDto {
    @ApiProperty({ type: [Number], example: [3, 17], description: `Positions (0-${BOARD_CELLS_MAX - 1}) of revealed cards whose winner did not come up; 1 to ${REROLL_CELLS_MAX} at once.` })
    @IsArray()
    @ArrayMinSize(1)
    @ArrayMaxSize(REROLL_CELLS_MAX)
    @ArrayUnique()
    @IsInt({ each: true })
    @Min(0, { each: true })
    @Max(BOARD_CELLS_MAX - 1, { each: true })
    positions: number[];
}

export class LiveStreamRequestDto {
    @ApiPropertyOptional({ example: 'display', enum: ['display', 'control'], description: 'Who listens. The control screen shows whether a display is connected.' })
    @IsOptional()
    @IsIn(['display', 'control'])
    client?: 'display' | 'control';
}

export class GetDrawResultsRequestDto {
    @ApiProperty({ enum: PrizeTier, enumName: 'PrizeTier', example: PrizeTier.Consolation, description: 'The prize whose boards are listed.' })
    @IsEnum(PrizeTier)
    prizeTier: PrizeTier;
}
