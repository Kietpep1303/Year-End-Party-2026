import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Transform, Type } from 'class-transformer';

// Import constants.
import {
    PARTICIPANT_CODE_MAX_LENGTH,
    PARTICIPANT_CODE_PATTERN,
    PARTICIPANT_DEPARTMENT_MAX_LENGTH,
    PARTICIPANT_NAME_MAX_LENGTH,
    PARTICIPANTS_PAGE_MAX,
    ROSTER_TEXT_MAX_LENGTH,
} from '@libs/common/constants/participants.constants';

// Import decorators.
import { IsOptionalNonNull } from '@libs/common/decorators/isOptionalNonNull.decorator';

// Import utils.
import { clean, toCode, trim } from '@libs/common/utils/text.util';

// Every column of the participants sheet.
export const PARTICIPANT_SORT_FIELDS = ['code', 'name', 'department', 'isActive', 'createdAt', 'updatedAt'] as const;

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

    @ApiPropertyOptional({ description: 'Search by code, name or department', example: '1001' })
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

export class CreateParticipantRequestDto {
    @ApiProperty({ example: '1001', description: 'The employee ID the cards roll to: 0-9, A-Z, "-" and "#", at most 8 characters (upper-cased).' })
    @IsString()
    @MinLength(1)
    @MaxLength(PARTICIPANT_CODE_MAX_LENGTH)
    @Matches(PARTICIPANT_CODE_PATTERN)
    @Transform(toCode)
    code: string;

    @ApiProperty({ example: 'Nguyễn Văn A' })
    @IsString()
    @MaxLength(PARTICIPANT_NAME_MAX_LENGTH)
    @Transform(clean)
    name: string;

    @ApiPropertyOptional({ example: 'Sales', description: 'Left out: empty.' })
    @IsOptionalNonNull()
    @IsString()
    @MaxLength(PARTICIPANT_DEPARTMENT_MAX_LENGTH)
    @Transform(clean)
    department?: string;
}

// Only the fields sent change. The code never does: draws name the participant by it.
export class UpdateParticipantRequestDto {
    @ApiPropertyOptional({ example: 'Nguyễn Văn An' })
    @IsOptionalNonNull()
    @IsString()
    @MaxLength(PARTICIPANT_NAME_MAX_LENGTH)
    @Transform(clean)
    name?: string;

    @ApiPropertyOptional({ example: 'Sales' })
    @IsOptionalNonNull()
    @IsString()
    @MaxLength(PARTICIPANT_DEPARTMENT_MAX_LENGTH)
    @Transform(clean)
    department?: string;

    @ApiPropertyOptional({ example: false, description: 'False: never drawn (kept for the results). True: drawn again.' })
    @IsOptionalNonNull()
    @IsBoolean()
    isActive?: boolean;
}
