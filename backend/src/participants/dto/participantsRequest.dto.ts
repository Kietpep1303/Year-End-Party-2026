import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';

// Import constants.
import { PARTICIPANTS_PAGE_MAX, ROSTER_TEXT_MAX_LENGTH } from '@libs/common/constants/participants.constants';

// Import utils.
import { trim } from '@libs/common/utils/text.util';

// Every column of the participants table on the Settings page.
export const PARTICIPANT_SORT_FIELDS = ['code', 'name', 'isActive', 'createdAt', 'updatedAt'] as const;

export class GetListOfParticipantsRequestDto {
    @ApiPropertyOptional({ description: 'The page number', example: 1 })
    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    @Min(1)
    @Max(2147483647)
    page?: number = 1;

    @ApiPropertyOptional({ description: 'The page size', example: 25 })
    @IsOptional()
    @IsNumber()
    @Type(() => Number)
    @Min(1)
    @Max(PARTICIPANTS_PAGE_MAX)
    limit?: number = 25;

    @ApiPropertyOptional({ description: 'Search by code or name', example: '1001' })
    @IsOptional()
    @IsString()
    @MaxLength(255)
    @Transform(trim)
    search?: string;

    @ApiPropertyOptional({ description: 'Filter by active status. Use "all" to include both. Left out: active only (the roster that is drawn from).', example: 'all', enum: ['true', 'false', 'all'] })
    @IsOptional()
    @IsIn(['true', 'false', 'all'])
    isActive?: 'true' | 'false' | 'all';

    @ApiPropertyOptional({ description: 'Sort by which field', example: 'code', enum: PARTICIPANT_SORT_FIELDS })
    @IsOptional()
    @IsIn(PARTICIPANT_SORT_FIELDS)
    sortBy?: (typeof PARTICIPANT_SORT_FIELDS)[number];

    @ApiPropertyOptional({ description: 'Sort order', example: 'asc', enum: ['asc', 'desc'] })
    @IsOptional()
    @IsIn(['asc', 'desc'])
    sortOrder?: 'asc' | 'desc';
}

export class ReplaceParticipantsRequestDto {
    @ApiProperty({
        description: 'The whole roster, one participant per line: "1001<TAB>Nguyễn Văn A", "1001 - Nguyễn Văn A", "1001" or a name alone. Empty: nobody (numbers are drawn).',
        example: '1001 - Nguyễn Văn A\n1002 - Trần Thị B',
    })
    @IsString()
    @MaxLength(ROSTER_TEXT_MAX_LENGTH)
    text: string;
}
