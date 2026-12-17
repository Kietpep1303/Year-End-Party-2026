import { HttpStatus, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

// Import repositories.
import { ParticipantsRepository } from '@src/participants/repositories/participants.repository';

// Import services.
import { LiveEventsService } from '@libs/services/liveEvents.module';

// Import dtos.
import { CreateParticipantRequestDto, GetListOfParticipantsRequestDto, ReplaceParticipantsRequestDto, UpdateParticipantRequestDto } from '@src/participants/dto/participantsRequest.dto';
import { GetListOfParticipantsResponseDto, ParticipantResponseDto, ReplaceParticipantsResponseDto } from '@src/participants/dto/participantsResponse.dto';

// Import mappers.
import { ParticipantsMapper } from '@src/participants/mappers/participants.mapper';

// Import utils.
import { lockKey } from '@libs/common/utils/advisoryLock.util';
import { parseRosterText } from '@src/participants/utils/rosterParser.util';
import { planRosterChanges } from '@src/participants/utils/rosterChanges.util';

// Import error exceptions.
import { CustomException } from '@libs/common/error-exceptions/customException';
import { HandleServiceError } from '@libs/common/decorators/handleServiceError.decorator';
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

// Serialises roster saves and single adds: both create participants, so this key guards the "one row per code" rule on create
// (the unique index on code is the safety net).
const ROSTER_LOCK_KEY = 'participants.roster';

// The bad lines a 400 lists, at most.
const ROSTER_ERRORS_SHOWN = 20;

@Injectable()
export class ParticipantsService {
    constructor(
        private readonly participantsRepository: ParticipantsRepository,
        private readonly liveEventsService: LiveEventsService,
        private readonly dataSource: DataSource,
    ) {}

    // --- Service methods ---
    @HandleServiceError(ErrorCode.GET_LIST_OF_PARTICIPANTS_SERVICE)
    async getListOfParticipants(dto: GetListOfParticipantsRequestDto): Promise<GetListOfParticipantsResponseDto> {
        const { data, total } = await this.participantsRepository.getListOfParticipants(dto);

        return {
            page: dto.page ?? 1,
            limit: dto.limit ?? 25,
            total,
            data: data.map((participant) => ParticipantsMapper.toResponseDto(participant)),
        };
    }

    // Make the roster sent the whole list of people who can be drawn. Nothing is saved when a line cannot be read.
    @HandleServiceError(ErrorCode.REPLACE_PARTICIPANTS_SERVICE)
    async replaceParticipants(dto: ReplaceParticipantsRequestDto): Promise<ReplaceParticipantsResponseDto> {
        const { entries, errors, duplicateCodes } = parseRosterText(dto.text);
        if (errors.length) {
            throw new CustomException(HttpStatus.BAD_REQUEST, ErrorCode.PARTICIPANT_ROSTER_INVALID, 'Some lines of the roster cannot be read.', {
                total: errors.length,
                lines: errors.slice(0, ROSTER_ERRORS_SHOWN),
            });
        }

        const result = await this.dataSource.transaction(async (transactionManager) => {
            await lockKey(transactionManager, ROSTER_LOCK_KEY);

            const existing = await this.participantsRepository.getAllParticipants(transactionManager);
            const changes = planRosterChanges(existing, entries);

            await this.participantsRepository.createParticipants(changes.toCreate, transactionManager);
            for (const { id, ...update } of changes.toUpdate) {
                await this.participantsRepository.updateParticipant(id, { ...update, isActive: true }, transactionManager);
            }
            await this.participantsRepository.deactivateParticipants(changes.toDeactivate, transactionManager);

            return {
                active: entries.length,
                created: changes.toCreate.length,
                updated: changes.toUpdate.length,
                deactivated: changes.toDeactivate.length,
            };
        });

        this.liveEventsService.notifyChanged();
        return { ...result, duplicateCodes };
    }

    // Add one participant (a new line of the sheet), active. A code already in the list, active or not, is refused.
    @HandleServiceError(ErrorCode.CREATE_PARTICIPANT_SERVICE)
    async createParticipant(dto: CreateParticipantRequestDto): Promise<ParticipantResponseDto> {
        const participant = await this.dataSource.transaction(async (transactionManager) => {
            await lockKey(transactionManager, ROSTER_LOCK_KEY);

            const existing = await this.participantsRepository.getParticipantByCode(dto.code, transactionManager);
            if (existing) throw new CustomException(HttpStatus.CONFLICT, ErrorCode.PARTICIPANT_CODE_EXISTS, 'A participant with this code already exists.', { code: dto.code });

            const id = await this.participantsRepository.createParticipant({ code: dto.code, name: dto.name, department: dto.department ?? '' }, transactionManager);
            return await this.participantsRepository.getParticipantById(id, transactionManager);
        });

        this.liveEventsService.notifyChanged();
        return ParticipantsMapper.toResponseDto(participant!);
    }

    // Change a participant's name or department, or set them active or inactive (an inactive one is never drawn). Last write wins:
    // each field is set outright, so there is nothing a stale write could undo but the field it sets.
    @HandleServiceError(ErrorCode.EDIT_PARTICIPANT_SERVICE)
    async updateParticipant(id: string, dto: UpdateParticipantRequestDto): Promise<ParticipantResponseDto> {
        const participant = await this.dataSource.transaction(async (transactionManager) => {
            const isLocked = await this.participantsRepository.lockParticipantById(id, transactionManager);
            if (!isLocked) throw new CustomException(HttpStatus.NOT_FOUND, ErrorCode.PARTICIPANT_NOT_FOUND, 'Participant not found.');

            const patch = Object.fromEntries(Object.entries({ name: dto.name, department: dto.department, isActive: dto.isActive }).filter(([, value]) => value !== undefined));
            if (Object.keys(patch).length) await this.participantsRepository.updateParticipant(id, patch, transactionManager);
            return await this.participantsRepository.getParticipantById(id, transactionManager);
        });

        this.liveEventsService.notifyChanged();
        return ParticipantsMapper.toResponseDto(participant!);
    }
}
