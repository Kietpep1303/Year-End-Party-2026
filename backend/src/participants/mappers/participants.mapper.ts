// Import entities.
import { ParticipantsEntity } from '@src/participants/entities/participants.entity';

// Import dtos.
import { ParticipantResponseDto } from '@src/participants/dto/participantsResponse.dto';

export class ParticipantsMapper {
    static toResponseDto(participant: ParticipantsEntity): ParticipantResponseDto {
        const dto = new ParticipantResponseDto();
        dto.id = participant.id;
        dto.code = participant.code;
        dto.name = participant.name;
        dto.department = participant.department;
        dto.isActive = participant.isActive;
        dto.createdAt = participant.createdAt;
        dto.updatedAt = participant.updatedAt;
        return dto;
    }
}
