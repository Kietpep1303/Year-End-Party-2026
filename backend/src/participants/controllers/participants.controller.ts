import { Body, Controller, Get, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

// Import services.
import { ParticipantsService } from '@src/participants/services/participants.service';

// Import decorators.
import { ApiErrorCase, ApiErrorResponses, DTO_VALIDATION_ERROR_CASE, serviceErrorCases } from '@libs/common/decorators/apiErrorResponses.decorator';

// Import enums.
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

// Import dtos.
import { CreateParticipantRequestDto, GetListOfParticipantsRequestDto, ReplaceParticipantsRequestDto, UpdateParticipantRequestDto } from '@src/participants/dto/participantsRequest.dto';
import { GetListOfParticipantsResponseDto, ParticipantResponseDto, ReplaceParticipantsResponseDto } from '@src/participants/dto/participantsResponse.dto';

const PARTICIPANT_ROSTER_INVALID_ERROR_CASE: ApiErrorCase = {
    status: HttpStatus.BAD_REQUEST,
    errorCode: ErrorCode.PARTICIPANT_ROSTER_INVALID,
    message: 'Some lines of the roster cannot be read.',
    errorDetails: { total: 1, lines: [{ line: 3, text: '123456789 - Nguyễn Văn A', reason: 'CodeTooLong' }] },
    detail: 'reason: CodeTooLong (over 8 characters), CodeCharacters (only 0-9, A-Z, "-" and "#"), NameTooLong, DepartmentTooLong (over 120 characters)',
};
const PARTICIPANT_NOT_FOUND_ERROR_CASE: ApiErrorCase = { status: HttpStatus.NOT_FOUND, errorCode: ErrorCode.PARTICIPANT_NOT_FOUND, message: 'Participant not found.' };
const PARTICIPANT_CODE_EXISTS_ERROR_CASE: ApiErrorCase = {
    status: HttpStatus.CONFLICT,
    errorCode: ErrorCode.PARTICIPANT_CODE_EXISTS,
    message: 'A participant with this code already exists.',
    errorDetails: { code: '1001' },
};

@ApiTags('[Participants] The roster drawn from.')
@Controller({ path: 'api/v1/participants', version: '1' })
export class ParticipantsController {
    constructor(private readonly participantsService: ParticipantsService) {}

    // GET /api/v1/participants
    @Get()
    @ApiOperation({ summary: 'Get a paginated list of participants (active only unless isActive says otherwise)' })
    @ApiResponse({ status: 200, description: 'List of participants retrieved successfully.', type: GetListOfParticipantsResponseDto })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE, ...serviceErrorCases(ErrorCode.GET_LIST_OF_PARTICIPANTS_SERVICE))
    async getListOfParticipants(@Query() dto: GetListOfParticipantsRequestDto): Promise<GetListOfParticipantsResponseDto> {
        return await this.participantsService.getListOfParticipants(dto);
    }

    // PUT /api/v1/participants
    @Put()
    @ApiOperation({ summary: 'Replace the roster: everyone sent is active, everyone left out becomes inactive' })
    @ApiResponse({ status: 200, description: 'Roster saved.', type: ReplaceParticipantsResponseDto })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE, PARTICIPANT_ROSTER_INVALID_ERROR_CASE, ...serviceErrorCases(ErrorCode.REPLACE_PARTICIPANTS_SERVICE))
    async replaceParticipants(@Body() dto: ReplaceParticipantsRequestDto): Promise<ReplaceParticipantsResponseDto> {
        return await this.participantsService.replaceParticipants(dto);
    }

    // POST /api/v1/participants
    @Post()
    @ApiOperation({ summary: 'Add one participant (active)' })
    @ApiResponse({ status: 201, description: 'Participant added.', type: ParticipantResponseDto })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE, PARTICIPANT_CODE_EXISTS_ERROR_CASE, ...serviceErrorCases(ErrorCode.CREATE_PARTICIPANT_SERVICE))
    async createParticipant(@Body() dto: CreateParticipantRequestDto): Promise<ParticipantResponseDto> {
        return await this.participantsService.createParticipant(dto);
    }

    // PATCH /api/v1/participants/:id
    @Patch(':id')
    @ApiOperation({ summary: 'Change a participant: name, department, or active (drawn) or inactive (never drawn)' })
    @ApiResponse({ status: 200, description: 'Participant saved.', type: ParticipantResponseDto })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE, PARTICIPANT_NOT_FOUND_ERROR_CASE, ...serviceErrorCases(ErrorCode.EDIT_PARTICIPANT_SERVICE))
    async updateParticipant(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateParticipantRequestDto): Promise<ParticipantResponseDto> {
        return await this.participantsService.updateParticipant(id, dto);
    }
}
