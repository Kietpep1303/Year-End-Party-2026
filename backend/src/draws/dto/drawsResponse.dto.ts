import { ApiProperty } from '@nestjs/swagger';

// Import dtos.
import { PrizeResponseDto } from '@src/prizes/dto/prizesResponse.dto';
import { SettingsResponseDto } from '@src/settings/dto/settingsResponse.dto';

// Import enums.
import { DrawBoardPhase, DrawRerollPhase, DrawShowCue } from '@libs/common/enums/draws/draws.enum';
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// A card. Its winner is hidden (code and name null) until it is fired, and while its reroll rolls.
export class DrawCellResponseDto {
    @ApiProperty({ example: 0 })
    position: number;

    @ApiProperty({ example: 4, description: 'Characters of the code: the reels the card shows, also while the code is hidden.' })
    codeLength: number;

    @ApiProperty({ type: String, example: '1001', nullable: true })
    code: string | null;

    @ApiProperty({ type: String, example: 'Nguyễn Văn A', nullable: true })
    name: string | null;

    @ApiProperty({ type: String, format: 'date-time', nullable: true })
    revealedAt: Date | null;

    @ApiProperty({ enum: PrizeTier, enumName: 'PrizeTier', nullable: true, example: PrizeTier.Special, description: 'The tier on the display when the card was fired.' })
    prizeTier: PrizeTier | null;

    @ApiProperty({ example: 0, description: 'Times the card was rerolled.' })
    rerollCount: number;
}

export class DrawBoardResponseDto {
    @ApiProperty({ example: '3f1c2b4e-6a7d-4c3e-9b1a-2d5e8f0a1b2c' })
    id: string;

    @ApiProperty({ example: 1, description: '1, 2, 3, ... among the boards of its prize in the round.' })
    number: number;

    @ApiProperty({ example: 0, description: 'Winners of its prize in the round before this board: card k shows the index base + k + 1.' })
    base: number;

    @ApiProperty({ enum: DrawBoardPhase, enumName: 'DrawBoardPhase', example: DrawBoardPhase.Running })
    phase: DrawBoardPhase;

    @ApiProperty({ example: 12 })
    revealedCount: number;

    @ApiProperty({ type: [DrawCellResponseDto] })
    cells: DrawCellResponseDto[];
}

export class DrawStageResponseDto {
    @ApiProperty({ example: true })
    headerVisible: boolean;

    @ApiProperty({ example: true })
    boardVisible: boolean;

    @ApiProperty({ enum: PrizeTier, enumName: 'PrizeTier', example: PrizeTier.Special })
    prizeTier: PrizeTier;

    @ApiProperty({ enum: DrawRerollPhase, enumName: 'DrawRerollPhase', nullable: true, example: null })
    rerollPhase: DrawRerollPhase | null;

    @ApiProperty({ type: [Number], example: [], description: 'The positions of the reroll running; empty when none runs.' })
    rerollPositions: number[];

    @ApiProperty({ example: false, description: 'The page before the board is on the display instead of it; no card is fired meanwhile.' })
    boardIntro: boolean;

    @ApiProperty({ description: 'When the board last came in. No card is fired until its wipe is over.' })
    boardShownAt: Date;

    @ApiProperty({ enum: DrawShowCue, enumName: 'DrawShowCue', example: DrawShowCue.Board, description: 'The scene on the display; cards are fired only on Board.' })
    showCue: DrawShowCue;

    @ApiProperty({ description: 'When the scene last started.' })
    showCueAt: Date;

    @ApiProperty({ example: false, description: 'The scene holds its frame.' })
    showPaused: boolean;
}

// A winner who did not come up, and who took the card instead. The new winner is hidden while the reroll rolls.
export class DrawRerollResponseDto {
    @ApiProperty({ example: '3f1c2b4e-6a7d-4c3e-9b1a-2d5e8f0a1b2c' })
    id: string;

    @ApiProperty({ example: 3 })
    position: number;

    @ApiProperty({ example: '1001' })
    oldCode: string;

    @ApiProperty({ example: 'Nguyễn Văn A' })
    oldName: string;

    @ApiProperty({ type: String, example: '1042', nullable: true })
    newCode: string | null;

    @ApiProperty({ type: String, example: 'Trần Thị B', nullable: true })
    newName: string | null;

    @ApiProperty()
    createdAt: Date;
}

export class DrawRoundResponseDto {
    @ApiProperty({ example: 1, description: 'Rounds are counted from the first; clearing the results starts the next.' })
    number: number;

    @ApiProperty({ example: 62, description: 'Cards fired in the round so far, on every board.' })
    winnerCount: number;
}

// Everything both screens show. Sent whole on every change (GET /draws/live, and the event stream).
export class LiveStateResponseDto {
    @ApiProperty({ example: 128, description: 'Goes up with every state built; a screen keeps the highest it has seen.' })
    revision: number;

    @ApiProperty({ type: DrawRoundResponseDto, nullable: true, description: 'Null before the first board is made.' })
    round: DrawRoundResponseDto | null;

    @ApiProperty({ type: DrawBoardResponseDto, nullable: true, description: 'The board on the display; null before the first board is made.' })
    board: DrawBoardResponseDto | null;

    @ApiProperty({ type: DrawStageResponseDto })
    stage: DrawStageResponseDto;

    @ApiProperty({ type: [DrawRerollResponseDto], description: 'Rerolls of the board on the display, oldest first.' })
    rerolls: DrawRerollResponseDto[];

    @ApiProperty({ type: [PrizeResponseDto] })
    prizes: PrizeResponseDto[];

    @ApiProperty({ type: SettingsResponseDto })
    settings: SettingsResponseDto;

    @ApiProperty({ example: 312, description: 'Active participants; 0 means numbers are drawn.' })
    participantCount: number;

    @ApiProperty({ example: false, description: 'True while someone holds the fire key.' })
    holding: boolean;

    @ApiProperty({ example: 1, description: 'Display screens listening to the event stream.' })
    displaysConnected: number;
}

// Every board of one prize in the open round, oldest first: the results sheet, one column per board.
export class DrawResultsResponseDto {
    @ApiProperty({ enum: PrizeTier, enumName: 'PrizeTier', example: PrizeTier.Consolation })
    prizeTier: PrizeTier;

    @ApiProperty({ type: Number, example: 1, nullable: true, description: 'The open round; null before the first board is made.' })
    roundNumber: number | null;

    @ApiProperty({ type: [DrawBoardResponseDto], description: 'Winners of cards not fired yet, and of rerolls still rolling, are hidden.' })
    boards: DrawBoardResponseDto[];
}

export class HoldFireResponseDto {
    @ApiProperty({ example: true })
    holding: boolean;
}
