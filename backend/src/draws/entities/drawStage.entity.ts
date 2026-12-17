import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

// Import enums.
import { DrawRerollPhase, DrawShowCue } from '@libs/common/enums/draws/draws.enum';
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// What the display shows right now (one row, id 1). Every write of the draws module locks this row first, so draws run one at a time.
@Entity({ name: 'stage', schema: 'draws' })
export class DrawStageEntity {
    @PrimaryColumn({ name: 'id', type: 'smallint' })
    id: number;

    @Column({ name: 'header_visible', type: 'boolean', default: true })
    headerVisible: boolean;

    @Column({ name: 'board_visible', type: 'boolean', default: true })
    boardVisible: boolean;

    @Column({ name: 'prize_tier', type: 'enum', enum: PrizeTier, enumName: 'prizes_tier_enum', default: PrizeTier.Special })
    prizeTier: PrizeTier;

    // Null when no reroll is running; reroll_positions is empty then (CHK_stage_reroll).
    @Column({ name: 'reroll_phase', type: 'enum', enum: DrawRerollPhase, enumName: 'stage_reroll_phase_enum', nullable: true })
    rerollPhase: DrawRerollPhase | null;

    @Column({ name: 'reroll_positions', type: 'smallint', array: true, default: () => "'{}'" })
    rerollPositions: number[];

    // The page before the board ("BẢNG 02 · 50 NGƯỜI TRÚNG") is on the display instead of it: New Board In puts it up, New Board Out
    // takes it down and the board comes in. No card is fired meanwhile.
    @Column({ name: 'board_intro', type: 'boolean', default: false })
    boardIntro: boolean;

    // When the board last came in (a new board, or shown again). No card is fired until its wipe is over.
    @Column({ name: 'board_shown_at', type: 'timestamptz' })
    boardShownAt: Date;

    // The scene on the display. Board is the draw itself: cards are fired only then.
    @Column({ name: 'show_cue', type: 'enum', enum: DrawShowCue, enumName: 'stage_show_cue_enum', default: DrawShowCue.Board })
    showCue: DrawShowCue;

    // When the scene last started (sending the same cue again plays it again from the start).
    @Column({ name: 'show_cue_at', type: 'timestamptz' })
    showCueAt: Date;

    // The scene holds its frame.
    @Column({ name: 'show_paused', type: 'boolean', default: false })
    showPaused: boolean;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
    updatedAt: Date;
}
