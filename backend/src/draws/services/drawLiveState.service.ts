import { Injectable, Logger, MessageEvent, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { DataSource } from 'typeorm';

// Import rxjs.
import { auditTime, catchError, concatMap, defer, EMPTY, finalize, from, interval, map, merge, Observable, ReplaySubject, startWith, Subject, Subscription, takeUntil } from 'rxjs';

// Import repositories.
import { DrawStageRepository } from '@src/draws/repositories/drawStage.repository';
import { DrawRoundsRepository } from '@src/draws/repositories/drawRounds.repository';
import { DrawBoardsRepository } from '@src/draws/repositories/drawBoards.repository';
import { DrawCellsRepository } from '@src/draws/repositories/drawCells.repository';
import { DrawRerollsRepository } from '@src/draws/repositories/drawRerolls.repository';
import { ParticipantsRepository } from '@src/participants/repositories/participants.repository';
import { PrizesRepository } from '@src/prizes/repositories/prizes.repository';
import { SettingsRepository } from '@src/settings/repositories/settings.repository';

// Import services.
import { LiveEventsService } from '@libs/services/liveEvents.module';

// Import dtos.
import { LiveStateResponseDto } from '@src/draws/dto/drawsResponse.dto';
import { LiveStreamRequestDto } from '@src/draws/dto/drawsRequest.dto';

// Import mappers.
import { DrawsMapper, rollingPositions } from '@src/draws/mappers/draws.mapper';
import { PrizesMapper } from '@src/prizes/mappers/prizes.mapper';
import { SettingsMapper } from '@src/settings/mappers/settings.mapper';

// Import error exceptions.
import { HandleServiceError } from '@libs/common/decorators/handleServiceError.decorator';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

// Changes closer together than this are sent as one state (holding the fire key reveals up to 20 cards a second).
const COALESCE_MS = 40;

// A comment-like event every so often, so proxies do not close a quiet stream.
const PING_INTERVAL_MS = 15000;

// The live state of the draw, for both screens: built from the database after every change, and sent whole to every listener (SSE).
// Also keeps what lives only in this process: whether the fire key is held, and how many displays listen. One backend process
// serves the draw (see project-overview.md).
@Injectable()
export class DrawLiveStateService implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly logger = new Logger(DrawLiveStateService.name);
    private readonly latest$ = new ReplaySubject<LiveStateResponseDto>(1);
    private readonly destroy$ = new Subject<void>();
    private subscription: Subscription | null = null;
    private revision = 0;
    private holding = false;
    private displaysConnected = 0;

    constructor(
        private readonly drawStageRepository: DrawStageRepository,
        private readonly drawRoundsRepository: DrawRoundsRepository,
        private readonly drawBoardsRepository: DrawBoardsRepository,
        private readonly drawCellsRepository: DrawCellsRepository,
        private readonly drawRerollsRepository: DrawRerollsRepository,
        private readonly participantsRepository: ParticipantsRepository,
        private readonly prizesRepository: PrizesRepository,
        private readonly settingsRepository: SettingsRepository,
        private readonly liveEventsService: LiveEventsService,
        private readonly dataSource: DataSource,
    ) {}

    onApplicationBootstrap(): void {
        this.subscription = this.liveEventsService.changed$
            .pipe(
                startWith(undefined),
                auditTime(COALESCE_MS),
                concatMap(() =>
                    from(this.getLiveState()).pipe(
                        catchError((error: unknown) => {
                            this.logger.error(error instanceof Error ? error.message : String(error));
                            return EMPTY;
                        }),
                    ),
                ),
            )
            .subscribe((state) => this.latest$.next(state));
    }

    onModuleDestroy(): void {
        this.subscription?.unsubscribe();
        this.destroy$.next();
        this.destroy$.complete();
    }

    // --- DRY methods ---
    private setDisplaysConnected(change: number): void {
        this.displaysConnected += change;
        this.liveEventsService.notifyChanged();
    }

    // --- Service methods ---
    setHolding(holding: boolean): void {
        if (this.holding === holding) return;
        this.holding = holding;
        this.liveEventsService.notifyChanged();
    }

    // Read in one repeatable-read transaction, so the state is one moment of the database.
    @HandleServiceError(ErrorCode.GET_LIVE_STATE_SERVICE)
    async getLiveState(): Promise<LiveStateResponseDto> {
        const revision = ++this.revision;

        return await this.dataSource.transaction('REPEATABLE READ', async (transactionManager) => {
            const stage = await this.drawStageRepository.getStage(transactionManager);
            const round = await this.drawRoundsRepository.getOpenRound(transactionManager);
            const board = round ? await this.drawBoardsRepository.getLatestBoardOfPrize(round.id, stage.prizeTier, transactionManager) : null;
            const cells = board ? await this.drawCellsRepository.getCellsOfBoard(board.id, transactionManager) : [];
            const rerolls = board ? await this.drawRerollsRepository.getRerollsOfBoard(board.id, transactionManager) : [];
            const winnerCount = round ? (await this.drawCellsRepository.getRevealedWinnersOfRound(round.id, transactionManager)).length : 0;
            const prizes = await this.prizesRepository.getAllPrizes(transactionManager);
            const settings = await this.settingsRepository.getSettings(transactionManager);
            const participantCount = await this.participantsRepository.countActiveParticipants(transactionManager);
            const rolling = rollingPositions(stage);

            return {
                revision,
                round: round ? { number: round.number, winnerCount } : null,
                board: board ? DrawsMapper.toBoardResponseDto(board, cells, rolling) : null,
                stage: DrawsMapper.toStageResponseDto(stage),
                rerolls: DrawsMapper.toRerollResponseDtos(rerolls, rolling),
                prizes: prizes.map((prize) => PrizesMapper.toResponseDto(prize)),
                settings: SettingsMapper.toResponseDto(settings),
                participantCount,
                holding: this.holding,
                displaysConnected: this.displaysConnected,
            };
        });
    }

    // The latest state at once, then every new one ("live" events), with a "ping" now and then. A display counts while it listens.
    stream(dto: LiveStreamRequestDto): Observable<MessageEvent> {
        const isDisplay = dto.client === 'display';

        return defer(() => {
            if (isDisplay) this.setDisplaysConnected(1);
            return merge(this.latest$.pipe(map((state): MessageEvent => ({ type: 'live', data: state }))), interval(PING_INTERVAL_MS).pipe(map((): MessageEvent => ({ type: 'ping', data: '' }))));
        }).pipe(
            takeUntil(this.destroy$),
            finalize(() => {
                if (isDisplay) this.setDisplaysConnected(-1);
            }),
        );
    }
}
