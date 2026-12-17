import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

// Import constants.
import { PRIZE_NAME_MAX_LENGTH } from '@libs/common/constants/prizes.constants';

// Import utils.
import { trim } from '@libs/common/utils/text.util';

export class UpdatePrizeRequestDto {
    @ApiProperty({ example: 'Xe máy Honda Vision', description: 'What the display shows for this tier. Empty: the tier\'s own name ("Special Prize").' })
    @IsString()
    @MaxLength(PRIZE_NAME_MAX_LENGTH)
    @Transform(trim)
    name: string;
}
