import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

// Import services.
import { SettingsService } from '@src/settings/services/settings.service';

// Import decorators.
import { ApiErrorCase, ApiErrorResponses, DTO_VALIDATION_ERROR_CASE, serviceErrorCases } from '@libs/common/decorators/apiErrorResponses.decorator';

// Import enums.
import { ErrorCode } from '@libs/common/enums/errorCode.enum';

// Import dtos.
import { UpdateSettingsRequestDto } from '@src/settings/dto/settingsRequest.dto';
import { SettingsResponseDto } from '@src/settings/dto/settingsResponse.dto';

const SETTINGS_NUMBER_RANGE_INVALID_ERROR_CASE: ApiErrorCase = {
    status: HttpStatus.BAD_REQUEST,
    errorCode: ErrorCode.SETTINGS_NUMBER_RANGE_INVALID,
    message: 'The lowest number must not be above the highest.',
    errorDetails: { minNumber: 500, maxNumber: 100 },
};

@ApiTags('[Settings] How the draw runs and looks.')
@Controller({ path: 'api/v1/settings', version: '1' })
export class SettingsController {
    constructor(private readonly settingsService: SettingsService) {}

    // GET /api/v1/settings
    @Get()
    @ApiOperation({ summary: 'Get the draw settings' })
    @ApiResponse({ status: 200, description: 'Settings retrieved successfully.', type: SettingsResponseDto })
    @ApiErrorResponses(...serviceErrorCases(ErrorCode.GET_SETTINGS_SERVICE))
    async getSettings(): Promise<SettingsResponseDto> {
        return await this.settingsService.getSettings();
    }

    // PATCH /api/v1/settings
    @Patch()
    @ApiOperation({ summary: 'Change some draw settings (only the fields sent change)' })
    @ApiResponse({ status: 200, description: 'Settings saved.', type: SettingsResponseDto })
    @ApiErrorResponses(DTO_VALIDATION_ERROR_CASE, SETTINGS_NUMBER_RANGE_INVALID_ERROR_CASE, ...serviceErrorCases(ErrorCode.EDIT_SETTINGS_SERVICE))
    async updateSettings(@Body() dto: UpdateSettingsRequestDto): Promise<SettingsResponseDto> {
        return await this.settingsService.updateSettings(dto);
    }

    // POST /api/v1/settings/reset
    @Post('reset')
    @ApiOperation({ summary: 'Put every draw setting back to its default (prize names are kept)' })
    @ApiResponse({ status: 200, description: 'Settings reset.', type: SettingsResponseDto })
    @ApiErrorResponses(...serviceErrorCases(ErrorCode.RESET_SETTINGS_SERVICE))
    @HttpCode(HttpStatus.OK)
    async resetSettings(): Promise<SettingsResponseDto> {
        return await this.settingsService.resetSettings();
    }
}
