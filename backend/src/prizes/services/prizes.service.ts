import { HttpStatus, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

// Import repositories.
import { PrizesRepository } from '@src/prizes/repositories/prizes.repository';

// Import services.
import { LiveEventsService } from '@libs/services/liveEvents.module';

// Import dtos.
import { UpdatePrizeRequestDto } from '@src/prizes/dto/prizesRequest.dto';
import { PrizeResponseDto } from '@src/prizes/dto/prizesResponse.dto';

// Import mappers.
import { PrizesMapper } from '@src/prizes/mappers/prizes.mapper';

// Import enums.
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// Import error exceptions.
import { CustomException } from '@libs/common/error-exceptions/customException';
import { HandleServiceError } from '@libs/common/decorators/handleServiceError.decorator';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

@Injectable()
export class PrizesService {
    constructor(
        private readonly prizesRepository: PrizesRepository,
        private readonly liveEventsService: LiveEventsService,
        private readonly dataSource: DataSource,
    ) {}

    // --- Service methods ---
    @HandleServiceError(ErrorCode.GET_LIST_OF_PRIZES_SERVICE)
    async getListOfPrizes(): Promise<PrizeResponseDto[]> {
        const prizes = await this.prizesRepository.getAllPrizes();
        return prizes.map((prize) => PrizesMapper.toResponseDto(prize));
    }

    // The name is set outright (no version check): two people typing a name at once is a "last one wins" by nature, and there is
    // nothing else on the row a stale write could undo.
    @HandleServiceError(ErrorCode.EDIT_PRIZE_SERVICE)
    async updatePrize(tier: PrizeTier, dto: UpdatePrizeRequestDto): Promise<PrizeResponseDto> {
        const prize = await this.dataSource.transaction(async (transactionManager) => {
            const isLocked = await this.prizesRepository.lockPrizeByTier(tier, transactionManager);
            if (!isLocked) throw new CustomException(HttpStatus.NOT_FOUND, ErrorCode.PRIZE_NOT_FOUND, 'Prize tier not found.');

            await this.prizesRepository.updatePrize(tier, { name: dto.name }, transactionManager);
            return await this.prizesRepository.getPrizeByTier(tier, transactionManager);
        });

        this.liveEventsService.notifyChanged();
        return PrizesMapper.toResponseDto(prize!);
    }
}
