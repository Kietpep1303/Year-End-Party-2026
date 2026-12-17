import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// A winner who did not come up, and who took the card instead. Append-only (TRG_rerolls_prevent_change).
@Entity({ name: 'rerolls', schema: 'draws' })
export class DrawRerollsEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'board_id', type: 'uuid' })
    boardId: string;

    @Column({ name: 'position', type: 'smallint' })
    position: number;

    @Column({ name: 'old_participant_id', type: 'uuid', nullable: true })
    oldParticipantId: string | null;

    @Column({ name: 'old_number_value', type: 'integer', nullable: true })
    oldNumberValue: number | null;

    @Column({ name: 'old_code', type: 'varchar', length: 8 })
    oldCode: string;

    @Column({ name: 'old_name', type: 'varchar', length: 120 })
    oldName: string;

    @Column({ name: 'new_participant_id', type: 'uuid', nullable: true })
    newParticipantId: string | null;

    @Column({ name: 'new_number_value', type: 'integer', nullable: true })
    newNumberValue: number | null;

    @Column({ name: 'new_code', type: 'varchar', length: 8 })
    newCode: string;

    @Column({ name: 'new_name', type: 'varchar', length: 120 })
    newName: string;

    // clock_timestamp(): rerolls of one transaction keep their order.
    @Column({ name: 'created_at', type: 'timestamptz', insert: false })
    createdAt: Date;
}
