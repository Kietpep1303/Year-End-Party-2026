import { ApiProperty } from '@nestjs/swagger';

export class ParticipantResponseDto {
    @ApiProperty({ example: '3f1c2b4e-6a7d-4c3e-9b1a-2d5e8f0a1b2c' })
    id: string;

    @ApiProperty({ example: '1001' })
    code: string;

    @ApiProperty({ example: 'Nguyễn Văn A' })
    name: string;

    @ApiProperty({ example: 'Sales', description: 'Empty when not known.' })
    department: string;

    @ApiProperty({ example: true, description: 'False when the last roster sent left this participant out.' })
    isActive: boolean;

    @ApiProperty()
    createdAt: Date;

    @ApiProperty()
    updatedAt: Date;
}

export class GetListOfParticipantsResponseDto {
    @ApiProperty({ example: 1 })
    page: number;

    @ApiProperty({ example: 25 })
    limit: number;

    @ApiProperty({ example: 312 })
    total: number;

    @ApiProperty({ type: [ParticipantResponseDto] })
    data: ParticipantResponseDto[];
}

export class ReplaceParticipantsResponseDto {
    @ApiProperty({ example: 312, description: 'Active participants after the change: everyone in the roster sent.' })
    active: number;

    @ApiProperty({ example: 12, description: 'Codes seen for the first time.' })
    created: number;

    @ApiProperty({ example: 4, description: 'Codes whose name changed, or that were inactive and are back.' })
    updated: number;

    @ApiProperty({ example: 3, description: 'Codes left out of the roster sent, now inactive.' })
    deactivated: number;

    @ApiProperty({ type: [String], example: ['1001'], description: 'Codes on more than one line: the first line was kept.' })
    duplicateCodes: string[];
}
