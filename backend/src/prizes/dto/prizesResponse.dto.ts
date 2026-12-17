import { ApiProperty } from '@nestjs/swagger';

// Import enums.
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

export class PrizeResponseDto {
    @ApiProperty({ enum: PrizeTier, enumName: 'PrizeTier', example: PrizeTier.Special })
    tier: PrizeTier;

    @ApiProperty({ example: 'Xe máy Honda Vision', description: 'The name set for the tier; empty when none is set.' })
    name: string;

    @ApiProperty({ example: 'Xe máy Honda Vision', description: "What the display shows: the name, or the tier's own name when none is set." })
    displayName: string;

    @ApiProperty()
    updatedAt: Date;
}
