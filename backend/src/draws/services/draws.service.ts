import { HttpStatus, Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

// Import entities.
import { DrawBoardsEntity } from '@src/draws/entities/drawBoards.entity';
import { DrawRoundsEntity } from '@src/draws/entities/drawRounds.entity';
import { DrawStageEntity } from '@src/draws/entities/drawStage.entity';

// Import repositories.
import { DrawStagePatch, DrawStageRepository } from '@src/draws/repositories/drawStage.repository';
import { DrawRoundsRepository } from '@src/draws/repositories/drawRounds.repository';
import { DrawBoardsRepository } from '@src/draws/repositories/drawBoards.repository';
import { DrawCellsRepository } from '@src/draws/repositories/drawCells.repository';
import { DrawRerollsRepository } from '@src/draws/repositories/drawRerolls.repository';
import { ParticipantsRepository } from '@src/participants/repositories/participants.repository';
import { SettingsRepository } from '@src/settings/repositories/settings.repository';

// Import services.
import { DrawLiveStateService } from '@src/draws/services/drawLiveState.service';
import { LiveEventsService } from '@libs/services/liveEvents.module';

// Import dtos.
import { CreateRerollRequestDto, GetDrawResultsRequestDto, UpdateStageRequestDto } from '@src/draws/dto/drawsRequest.dto';
import { DrawResultsResponseDto, LiveStateResponseDto } from '@src/draws/dto/drawsResponse.dto';

// Import mappers.
import { DrawsMapper, rollingPositions } from '@src/draws/mappers/draws.mapper';

// Import constants.
import { BOARD_WIPE_MS } from '@libs/common/constants/draws.constants';

// Import enums.
import { DrawRerollPhase, DrawRevealOutcome, DrawShowCue } from '@libs/common/enums/draws/draws.enum';
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// Import utils.
import { countRevealed } from '@src/draws/utils/drawBoard.util';
import { DrawWinner, exclusionsOf, pickWinners } from '@src/draws/utils/drawPicker.util';

// Import error exceptions.
import { CustomException } from '@libs/common/error-exceptions/customException';
import { HandleServiceError } from '@libs/common/decorators/handleServiceError.decorator';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

// Every write here locks the stage row first, so the draw changes one step at a time.
@Injectable()
export class DrawsService {
    constructor(
        private readonly drawStageRepository: DrawStageRepository,
        private readonly drawRoundsRepository: DrawRoundsRepository,
        private readonly drawBoardsRepository: DrawBoardsRepository,
        private readonly drawCellsRepository: DrawCellsRepository,
        private readonly drawRerollsRepository: DrawRerollsRepository,
        private readonly participantsRepository: ParticipantsRepository,
        private readonly settingsRepository: SettingsRepository,
        private readonly drawLiveStateService: DrawLiveStateService,
        private readonly liveEventsService: LiveEventsService,
        private readonly dataSource: DataSource,
    ) {}

    // --- DRY methods ---
    // Run one operator command in a transaction, tell the screens, and return the new live state.
    private async runCommand(command: (manager: EntityManager) => Promise<void>): Promise<LiveStateResponseDto> {
        await this.dataSource.transaction(command);
        this.liveEventsService.notifyChanged();
        return await this.drawLiveStateService.getLiveState();
    }

    private async lockAndGetStage(manager: EntityManager): Promise<DrawStageEntity> {
        await this.drawStageRepository.lockStage(manager);
        return await this.drawStageRepository.getStage(manager);
    }

    private assertNoReroll(stage: DrawStageEntity): void {
        if (stage.rerollPhase) throw new CustomException(HttpStatus.CONFLICT, ErrorCode.DRAW_REROLL_IN_PROGRESS, 'A reroll is running. Finish it first.');
    }

    // The board is on the display only in the Board scene; the show before it covers the screen.
    private assertBoardScene(stage: DrawStageEntity): void {
        if (stage.showCue !== DrawShowCue.Board) throw new CustomException(HttpStatus.CONFLICT, ErrorCode.DRAW_SHOW_RUNNING, 'A show scene is on the display. Go to the board scene first.');
    }

    private assertRerollPhase(stage: DrawStageEntity, phase: DrawRerollPhase): void {
        if (stage.rerollPhase !== phase) {
            throw new CustomException(HttpStatus.CONFLICT, ErrorCode.DRAW_REROLL_PHASE_INVALID, 'The reroll is not at that step.', { expected: phase, actual: stage.rerollPhase });
        }
    }

    // The board on the display: the newest one of the prize on the stage, in the open round.
    private async getCurrentBoard(stage: DrawStageEntity, manager: EntityManager): Promise<{ round: DrawRoundsEntity; board: DrawBoardsEntity } | null> {
        const round = await this.drawRoundsRepository.getOpenRound(manager);
        const board = round ? await this.drawBoardsRepository.getLatestBoardOfPrize(round.id, stage.prizeTier, manager) : null;
        return round && board ? { round, board } : null;
    }

    // Who may not win again in the round: everyone rerolled out of it (they did not come up), and with "no repeat" every winner so far,
    // of every prize.
    private async getRoundWinners(roundId: string, noRepeat: boolean, manager: EntityManager): Promise<Pick<DrawWinner, 'participantId' | 'numberValue'>[]> {
        const rerolledOut = await this.drawRerollsRepository.getRerolledOutOfRound(roundId, manager);
        return noRepeat ? [...rerolledOut, ...(await this.drawCellsRepository.getRevealedWinnersOfRound(roundId, manager))] : rerolledOut;
    }

    // Pick `count` winners, never one of `taken`, from the roster (or the number range while it is empty).
    private async pickWinners(count: number, taken: Pick<DrawWinner, 'participantId' | 'numberValue'>[], manager: EntityManager): Promise<DrawWinner[]> {
        const settings = await this.settingsRepository.getSettings(manager);
        const participants = await this.participantsRepository.getActiveParticipants(manager);
        return pickWinners(participants, { min: settings.minNumber, max: settings.maxNumber }, count, exclusionsOf(taken));
    }

    // The prize's next board in the round, its winners picked now. It may hold fewer cards than asked (nobody left), or none.
    private async createNextBoard(round: DrawRoundsEntity, prizeTier: PrizeTier, manager: EntityManager): Promise<void> {
        const previous = await this.drawBoardsRepository.getLatestBoardOfPrize(round.id, prizeTier, manager);
        const base = previous ? previous.base + countRevealed(await this.drawCellsRepository.getCellsOfBoard(previous.id, manager)) : 0;
        const board = await this.drawBoardsRepository.createBoard({ roundId: round.id, prizeTier, number: (previous?.number ?? 0) + 1, base }, manager);

        const settings = await this.settingsRepository.getSettings(manager);
        const winners = await this.pickWinners(settings.winnersPerBoard, await this.getRoundWinners(round.id, settings.noRepeat, manager), manager);
        await this.drawCellsRepository.createCells(board.id, winners, manager);
    }

    // --- Service methods ---
    // New Board In: the next board of the prize on the stage, behind its page on the display ("LƯỢT 2") until New Board Out. Winners
    // already shown stay winners of the round.
    // Every board of a prize in the open round, read as one moment of the database (as the live state is).
    @HandleServiceError(ErrorCode.GET_DRAW_RESULTS_SERVICE)
    async getDrawResults(dto: GetDrawResultsRequestDto): Promise<DrawResultsResponseDto> {
        return await this.dataSource.transaction('REPEATABLE READ', async (transactionManager) => {
            const stage = await this.drawStageRepository.getStage(transactionManager);
            const round = await this.drawRoundsRepository.getOpenRound(transactionManager);
            const boards = round ? await this.drawBoardsRepository.getBoardsOfPrize(round.id, dto.prizeTier, transactionManager) : [];
            // Only the board on the display can have a reroll rolling.
            const rolling = dto.prizeTier === stage.prizeTier ? rollingPositions(stage) : new Set<number>();
            const latestId = boards.at(-1)?.id;

            const results = new DrawResultsResponseDto();
            results.prizeTier = dto.prizeTier;
            results.roundNumber = round?.number ?? null;
            results.boards = [];
            for (const board of boards) {
                const cells = await this.drawCellsRepository.getCellsOfBoard(board.id, transactionManager);
                results.boards.push(DrawsMapper.toBoardResponseDto(board, cells, board.id === latestId ? rolling : new Set()));
            }
            return results;
        });
    }

    @HandleServiceError(ErrorCode.CREATE_BOARD_SERVICE)
    async createBoard(): Promise<LiveStateResponseDto> {
        return await this.runCommand(async (transactionManager) => {
            const stage = await this.lockAndGetStage(transactionManager);
            this.assertNoReroll(stage);

            const round = (await this.drawRoundsRepository.getOpenRound(transactionManager)) ?? (await this.drawRoundsRepository.createRound(transactionManager));
            await this.createNextBoard(round, stage.prizeTier, transactionManager);
            await this.drawStageRepository.updateStage({ boardVisible: true, boardIntro: true, boardShownAt: new Date() }, transactionManager);
        });
    }

    // Clear the results: the round ends for every prize (its winners may win again) and a new one starts with a new board of the prize
    // on the stage, behind its page like New Board In. Also ends a reroll left running.
    @HandleServiceError(ErrorCode.RESET_DRAWS_SERVICE)
    async resetDraws(): Promise<LiveStateResponseDto> {
        return await this.runCommand(async (transactionManager) => {
            const stage = await this.lockAndGetStage(transactionManager);

            const openRound = await this.drawRoundsRepository.getOpenRound(transactionManager);
            if (openRound) await this.drawRoundsRepository.endRound(openRound.id, transactionManager);

            const round = await this.drawRoundsRepository.createRound(transactionManager);
            await this.createNextBoard(round, stage.prizeTier, transactionManager);
            await this.drawStageRepository.updateStage({ boardVisible: true, boardIntro: true, boardShownAt: new Date(), rerollPhase: null, rerollPositions: [] }, transactionManager);
        });
    }

    @HandleServiceError(ErrorCode.EDIT_STAGE_SERVICE)
    async updateStage(dto: UpdateStageRequestDto): Promise<LiveStateResponseDto> {
        return await this.runCommand(async (transactionManager) => {
            const stage = await this.lockAndGetStage(transactionManager);
            const patch: DrawStagePatch = { headerVisible: dto.headerVisible };

            // Another prize brings its own board (or none yet): the page of the last one goes, and no card is fired until the board's
            // wipe is over.
            if (dto.prizeTier !== undefined && dto.prizeTier !== stage.prizeTier) {
                this.assertNoReroll(stage);
                patch.prizeTier = dto.prizeTier;
                patch.boardIntro = false;
                patch.boardShownAt = new Date();
            }

            if (dto.boardVisible !== undefined && dto.boardVisible !== stage.boardVisible) {
                this.assertNoReroll(stage);
                patch.boardVisible = dto.boardVisible;
                if (dto.boardVisible) patch.boardShownAt = new Date();
            }

            // New Board Out: the page goes, the board comes in (no card is fired until its wipe is over).
            if (dto.boardIntro !== undefined && dto.boardIntro !== stage.boardIntro) {
                this.assertNoReroll(stage);
                patch.boardIntro = dto.boardIntro;
                if (!dto.boardIntro) patch.boardShownAt = new Date();
            }

            if (dto.showCue !== undefined) {
                if (dto.showCue !== DrawShowCue.Board) this.assertNoReroll(stage);
                patch.showCue = dto.showCue;
                patch.showCueAt = new Date();
                patch.showPaused = false;
                // Back from the show the board comes in again: no card is fired until its wipe is over.
                if (dto.showCue === DrawShowCue.Board && stage.showCue !== DrawShowCue.Board) patch.boardShownAt = new Date();
            }
            if (dto.showPaused !== undefined) patch.showPaused = dto.showPaused;

            await this.drawStageRepository.updateStage(patch, transactionManager);
        });
    }

    // Cancel revealed cards whose winner did not come up: each gets a new winner, kept hidden while the cards roll.
    @HandleServiceError(ErrorCode.CREATE_REROLL_SERVICE)
    async createReroll(dto: CreateRerollRequestDto): Promise<LiveStateResponseDto> {
        return await this.runCommand(async (transactionManager) => {
            const stage = await this.lockAndGetStage(transactionManager);
            this.assertNoReroll(stage);
            this.assertBoardScene(stage);
            if (!stage.boardVisible || stage.boardIntro) throw new CustomException(HttpStatus.CONFLICT, ErrorCode.DRAW_BOARD_HIDDEN, 'The board is out. Bring it in first.');

            const current = await this.getCurrentBoard(stage, transactionManager);
            if (!current) throw new CustomException(HttpStatus.NOT_FOUND, ErrorCode.DRAW_BOARD_NOT_FOUND, 'There is no board yet.');

            const positions = [...dto.positions].sort((a, b) => a - b);
            const cells = await this.drawCellsRepository.lockCellsAtPositions(current.board.id, positions, transactionManager);
            const missing = positions.filter((position) => !cells.some((cell) => cell.position === position));
            if (missing.length) throw new CustomException(HttpStatus.NOT_FOUND, ErrorCode.DRAW_CELL_NOT_FOUND, 'The board has no card at some of these positions.', { positions: missing });

            const unrevealed = cells.filter((cell) => cell.revealedAt === null).map((cell) => cell.position);
            if (unrevealed.length) throw new CustomException(HttpStatus.CONFLICT, ErrorCode.DRAW_CELL_NOT_REVEALED, 'Only cards already fired can be rerolled.', { positions: unrevealed });

            const settings = await this.settingsRepository.getSettings(transactionManager);
            const boardWinners = await this.drawCellsRepository.getCellsOfBoard(current.board.id, transactionManager);
            const taken = [...(await this.getRoundWinners(current.round.id, settings.noRepeat, transactionManager)), ...boardWinners];
            const winners = await this.pickWinners(cells.length, taken, transactionManager);
            if (winners.length < cells.length) {
                throw new CustomException(HttpStatus.CONFLICT, ErrorCode.DRAW_NOT_ENOUGH_PARTICIPANTS, 'Not enough people are left to draw from.', { needed: cells.length, left: winners.length });
            }

            await this.drawRerollsRepository.createRerolls(
                cells.map((cell, index) => ({
                    boardId: current.board.id,
                    position: cell.position,
                    oldParticipantId: cell.participantId,
                    oldNumberValue: cell.numberValue,
                    oldCode: cell.code,
                    oldName: cell.name,
                    newParticipantId: winners[index].participantId,
                    newNumberValue: winners[index].numberValue,
                    newCode: winners[index].code,
                    newName: winners[index].name,
                })),
                transactionManager,
            );
            for (const [index, cell] of cells.entries()) await this.drawCellsRepository.replaceWinner(cell.id, winners[index], transactionManager);
            await this.drawStageRepository.updateStage({ rerollPhase: DrawRerollPhase.Rolling, rerollPositions: positions }, transactionManager);
        });
    }

    // Stop the rolling cards: the new winners are shown.
    @HandleServiceError(ErrorCode.STOP_REROLL_SERVICE)
    async stopReroll(): Promise<LiveStateResponseDto> {
        return await this.runCommand(async (transactionManager) => {
            this.assertRerollPhase(await this.lockAndGetStage(transactionManager), DrawRerollPhase.Rolling);
            await this.drawStageRepository.updateStage({ rerollPhase: DrawRerollPhase.Stopping }, transactionManager);
        });
    }

    // Send the rerolled cards back to their places on the board.
    @HandleServiceError(ErrorCode.FINISH_REROLL_SERVICE)
    async finishReroll(): Promise<LiveStateResponseDto> {
        return await this.runCommand(async (transactionManager) => {
            this.assertRerollPhase(await this.lockAndGetStage(transactionManager), DrawRerollPhase.Stopping);
            await this.drawStageRepository.updateStage({ rerollPhase: null, rerollPositions: [] }, transactionManager);
        });
    }

    // Fire the next card of the board (one shot of the fire key). Nothing happens while the board is out or coming in, or a reroll runs.
    @HandleServiceError(ErrorCode.REVEAL_NEXT_CELL_SERVICE)
    async revealNextCell(): Promise<DrawRevealOutcome> {
        const outcome = await this.dataSource.transaction(async (transactionManager) => {
            const stage = await this.lockAndGetStage(transactionManager);
            if (!stage.boardVisible || stage.boardIntro || stage.rerollPhase || stage.showCue !== DrawShowCue.Board) return DrawRevealOutcome.Unavailable;
            if (Date.now() < stage.boardShownAt.getTime() + BOARD_WIPE_MS) return DrawRevealOutcome.Wait;

            const current = await this.getCurrentBoard(stage, transactionManager);
            if (!current) return DrawRevealOutcome.Unavailable;

            const cell = await this.drawCellsRepository.lockNextUnrevealedCell(current.board.id, transactionManager);
            if (!cell) return DrawRevealOutcome.BoardFinished;

            await this.drawCellsRepository.revealCell(cell.id, current.board.prizeTier, transactionManager);
            return DrawRevealOutcome.Revealed;
        });

        if (outcome === DrawRevealOutcome.Revealed) this.liveEventsService.notifyChanged();
        return outcome;
    }
}
