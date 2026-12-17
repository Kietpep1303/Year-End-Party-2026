// Import entities.
import { PrizesEntity } from '@src/prizes/entities/prizes.entity';

// Import dtos.
import { PrizeResponseDto } from '@src/prizes/dto/prizesResponse.dto';

// Import constants.
import { PRIZE_DEFAULT_NAMES } from '@libs/common/constants/prizes.constants';

export class PrizesMapper {
    static toResponseDto(prize: PrizesEntity): PrizeResponseDto {
        const dto = new PrizeResponseDto();
        dto.tier = prize.tier;
        dto.name = prize.name;
        dto.displayName = prize.name || PRIZE_DEFAULT_NAMES[prize.tier];
        dto.updatedAt = prize.updatedAt;
        return dto;
    }
}
