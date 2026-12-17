import { Body, Controller, Get, HttpStatus, Param, ParseEnumPipe, Patch } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

// Import services.
import { PrizesService } from '@src/prizes/services/prizes.service';

// Import decorators.
import { ApiErrorCase, ApiErrorResponses, DTO_VALIDATION_ERROR_CASE, serviceErrorCases } from '@libs/common/decorators/apiErrorResponses.decorator';

// Import enums.
import { ErrorCode } from '@libs/common/enums/errorCode.enum';
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// Import dtos.
import { UpdatePrizeRequestDto } from '@src/prizes/dto/prizesRequest.dto';
import { PrizeResponseDto } from '@src/prizes/dto/prizesResponse.dto';

const PRIZE_NOT_FOUND_ERROR_CASE: ApiErrorCase = { status: HttpStatus.NOT_FOUND, errorCode: ErrorCode.PRIZE_NOT_FOUND, message: 'Prize tier not found.' };

@ApiTags('[Prizes] The six prize tiers and their names.')
@Controller({ path: 'api/v1/prizes', version: '1' })
export class PrizesController {
    constructor(private readonly prizesService: PrizesService) {}

    // GET /api/v1/prizes
    @Get()
    @ApiOperation({ summary: 'Get the six prize tiers, from the top' })
    @ApiResponse({ status: 200, description: 'Prize tiers retrieved successfully.', type: [PrizeResponseDto] })
    @ApiErrorResponses(...serviceErrorCases(ErrorCode.GET_LIST_OF_PRIZES_SERVICE))
    async getListOfPrizes(): Promise<PrizeResponseDto[]> {
        return await this.prizesService.getListOfPrizes();
    }

    // PATCH /api/v1/prizes/:tier
    @Patch(':tier')
    @ApiOperation({ summary: "Set the name a prize tier shows (empty: the tier's own name)" })
    @ApiParam({ name: 'tier', enum: PrizeTier, enumName: 'PrizeTier' })
    @ApiResponse({ status: 200, description: 'Prize name saved.', type: PrizeResponseDto })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE, PRIZE_NOT_FOUND_ERROR_CASE, ...serviceErrorCases(ErrorCode.EDIT_PRIZE_SERVICE))
    async updatePrize(@Param('tier', new ParseEnumPipe(PrizeTier)) tier: PrizeTier, @Body() dto: UpdatePrizeRequestDto): Promise<PrizeResponseDto> {
        return await this.prizesService.updatePrize(tier, dto);
    }
}
