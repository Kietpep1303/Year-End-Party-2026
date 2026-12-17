import { Body, Controller, Get, HttpCode, HttpStatus, MessageEvent, Patch, Post, Query, Sse } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiResponse, ApiTags } from '@nestjs/swagger';

// Import rxjs.
import { Observable } from 'rxjs';

// Import services.
import { DrawsService } from '@src/draws/services/draws.service';
import { DrawHoldService } from '@src/draws/services/drawHold.service';
import { DrawLiveStateService } from '@src/draws/services/drawLiveState.service';

// Import decorators.
import { ApiErrorCase, ApiErrorResponses, DTO_VALIDATION_ERROR_CASE, serviceErrorCases } from '@libs/common/decorators/apiErrorResponses.decorator';

// Import enums.
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

// Import dtos.
import { CreateRerollRequestDto, GetDrawResultsRequestDto, HoldFireRequestDto, LiveStreamRequestDto, UpdateStageRequestDto } from '@src/draws/dto/drawsRequest.dto';
import { DrawResultsResponseDto, HoldFireResponseDto, LiveStateResponseDto } from '@src/draws/dto/drawsResponse.dto';

const DRAW_REROLL_IN_PROGRESS_ERROR_CASE: ApiErrorCase = { status: HttpStatus.CONFLICT, errorCode: ErrorCode.DRAW_REROLL_IN_PROGRESS, message: 'A reroll is running. Finish it first.' };
const DRAW_REROLL_PHASE_INVALID_ERROR_CASE: ApiErrorCase = {
    status: HttpStatus.CONFLICT,
    errorCode: ErrorCode.DRAW_REROLL_PHASE_INVALID,
    message: 'The reroll is not at that step.',
    errorDetails: { expected: 'Rolling', actual: null },
};

@ApiTags('[Draws] The board, the fire key, rerolls and the live state of both screens.')
@Controller({ path: 'api/v1/draws', version: '1' })
export class DrawsController {
    constructor(
        private readonly drawsService: DrawsService,
        private readonly drawHoldService: DrawHoldService,
        private readonly drawLiveStateService: DrawLiveStateService,
    ) {}

    // GET /api/v1/draws/live
    @Get('live')
    @ApiOperation({ summary: 'Get the live state: board, stage, rerolls, prizes, settings (winners of cards not fired yet are hidden)' })
    @ApiResponse({ status: 200, description: 'Live state retrieved successfully.', type: LiveStateResponseDto })
    @ApiErrorResponses(...serviceErrorCases(ErrorCode.GET_LIVE_STATE_SERVICE))
    async getLiveState(): Promise<LiveStateResponseDto> {
        return await this.drawLiveStateService.getLiveState();
    }

    // GET /api/v1/draws/events
    @Sse('events')
    @ApiOperation({ summary: 'Server-sent events: the live state at once and after every change ("live", data: LiveStateResponseDto), and "ping" every 15 s' })
    @ApiProduces('text/event-stream')
    @ApiResponse({ status: 200, description: 'Event stream opened.' })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE)
    streamLiveState(@Query() dto: LiveStreamRequestDto): Observable<MessageEvent> {
        return this.drawLiveStateService.stream(dto);
    }

    // GET /api/v1/draws/results
    @Get('results')
    @ApiOperation({ summary: 'Get every board of a prize in the open round, with its winners so far (the results sheet)' })
    @ApiResponse({ status: 200, description: 'Results retrieved successfully.', type: DrawResultsResponseDto })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE, ...serviceErrorCases(ErrorCode.GET_DRAW_RESULTS_SERVICE))
    async getDrawResults(@Query() dto: GetDrawResultsRequestDto): Promise<DrawResultsResponseDto> {
        return await this.drawsService.getDrawResults(dto);
    }

    // POST /api/v1/draws/boards
    @Post('boards')
    @ApiOperation({ summary: 'New Board In: make a new board (winners picked now, kept hidden until fired), shown behind its page until boardIntro goes false' })
    @ApiResponse({ status: 201, description: 'Board made.', type: LiveStateResponseDto })
    @ApiErrorResponses(DRAW_REROLL_IN_PROGRESS_ERROR_CASE, ...serviceErrorCases(ErrorCode.CREATE_BOARD_SERVICE))
    async createBoard(): Promise<LiveStateResponseDto> {
        return await this.drawsService.createBoard();
    }

    // POST /api/v1/draws/rounds
    @Post('rounds')
    @ApiOperation({ summary: 'Clear the results: end the round (its winners may win again) and start a new one with a new board' })
    @ApiResponse({ status: 201, description: 'New round started.', type: LiveStateResponseDto })
    @ApiErrorResponses(...serviceErrorCases(ErrorCode.RESET_DRAWS_SERVICE))
    async resetDraws(): Promise<LiveStateResponseDto> {
        return await this.drawsService.resetDraws();
    }

    // PATCH /api/v1/draws/stage
    @Patch('stage')
    @ApiOperation({ summary: 'Header in/out, board in/out, prize tier on the display' })
    @ApiResponse({ status: 200, description: 'Stage changed.', type: LiveStateResponseDto })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE, DRAW_REROLL_IN_PROGRESS_ERROR_CASE, ...serviceErrorCases(ErrorCode.EDIT_STAGE_SERVICE))
    async updateStage(@Body() dto: UpdateStageRequestDto): Promise<LiveStateResponseDto> {
        return await this.drawsService.updateStage(dto);
    }

    // POST /api/v1/draws/hold
    @Post('hold')
    @ApiOperation({ summary: 'The fire key: holding true starts firing (and is the beat while held), false stops it' })
    @ApiResponse({ status: 200, description: 'Fire key state.', type: HoldFireResponseDto })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE, ...serviceErrorCases(ErrorCode.HOLD_FIRE_SERVICE))
    @HttpCode(HttpStatus.OK)
    async holdFire(@Body() dto: HoldFireRequestDto): Promise<HoldFireResponseDto> {
        return await this.drawHoldService.holdFire(dto);
    }

    // POST /api/v1/draws/rerolls
    @Post('rerolls')
    @ApiOperation({ summary: 'Cancel fired cards whose winner did not come up; they roll to new winners in the middle of the screen' })
    @ApiResponse({ status: 201, description: 'Reroll started.', type: LiveStateResponseDto })
    @ApiErrorResponses(
        DTO_VALIDATION_ERROR_CASE,
        DRAW_REROLL_IN_PROGRESS_ERROR_CASE,
        { status: HttpStatus.CONFLICT, errorCode: ErrorCode.DRAW_BOARD_HIDDEN, message: 'The board is out. Bring it in first.' },
        { status: HttpStatus.CONFLICT, errorCode: ErrorCode.DRAW_CELL_NOT_REVEALED, message: 'Only cards already fired can be rerolled.', errorDetails: { positions: [12] } },
        { status: HttpStatus.CONFLICT, errorCode: ErrorCode.DRAW_NOT_ENOUGH_PARTICIPANTS, message: 'Not enough people are left to draw from.', errorDetails: { needed: 3, left: 1 } },
        { status: HttpStatus.NOT_FOUND, errorCode: ErrorCode.DRAW_BOARD_NOT_FOUND, message: 'There is no board yet.' },
        { status: HttpStatus.NOT_FOUND, errorCode: ErrorCode.DRAW_CELL_NOT_FOUND, message: 'The board has no card at some of these positions.', errorDetails: { positions: [49] } },
        ...serviceErrorCases(ErrorCode.CREATE_REROLL_SERVICE),
    )
    async createReroll(@Body() dto: CreateRerollRequestDto): Promise<LiveStateResponseDto> {
        return await this.drawsService.createReroll(dto);
    }

    // POST /api/v1/draws/rerolls/stop
    @Post('rerolls/stop')
    @ApiOperation({ summary: 'Stop the rolling cards: the new winners are shown' })
    @ApiResponse({ status: 200, description: 'Reroll stopped.', type: LiveStateResponseDto })
    @ApiErrorResponses(DRAW_REROLL_PHASE_INVALID_ERROR_CASE, ...serviceErrorCases(ErrorCode.STOP_REROLL_SERVICE))
    @HttpCode(HttpStatus.OK)
    async stopReroll(): Promise<LiveStateResponseDto> {
        return await this.drawsService.stopReroll();
    }

    // POST /api/v1/draws/rerolls/finish
    @Post('rerolls/finish')
    @ApiOperation({ summary: 'Send the rerolled cards back to their places' })
    @ApiResponse({ status: 200, description: 'Reroll finished.', type: LiveStateResponseDto })
    @ApiErrorResponses(DRAW_REROLL_PHASE_INVALID_ERROR_CASE, ...serviceErrorCases(ErrorCode.FINISH_REROLL_SERVICE))
    @HttpCode(HttpStatus.OK)
    async finishReroll(): Promise<LiveStateResponseDto> {
        return await this.drawsService.finishReroll();
    }
}
