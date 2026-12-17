import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Import enums.
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// One card of a board. Its winner is picked when the board is made and kept from the screens until the card is fired.
// The winner is a participant, or a number while the roster is empty (exactly one of the two).
@Entity({ name: 'cells', schema: 'draws' })
export class DrawCellsEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'board_id', type: 'uuid' })
    boardId: string;

    // 0..49, five to a row.
    @Column({ name: 'position', type: 'smallint' })
    position: number;

    @Column({ name: 'participant_id', type: 'uuid', nullable: true })
    participantId: string | null;

    @Column({ name: 'number_value', type: 'integer', nullable: true })
    numberValue: number | null;

    // What the card rolls to: the participant's code, or the number padded to the digits of the highest number.
    @Column({ name: 'code', type: 'varchar', length: 8 })
    code: string;

    @Column({ name: 'name', type: 'varchar', length: 120, default: '' })
    name: string;

    @Column({ name: 'revealed_at', type: 'timestamptz', nullable: true })
    revealedAt: Date | null;

    // The tier on the display when the card was fired.
    @Column({ name: 'prize_tier', type: 'enum', enum: PrizeTier, enumName: 'prizes_tier_enum', nullable: true })
    prizeTier: PrizeTier | null;

    @Column({ name: 'reroll_count', type: 'smallint', default: 0 })
    rerollCount: number;
}
