import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// From one "clear results" to the next. "No repeat" looks at the winners of the open round (ended_at null; at most one, UQ_rounds_open).
@Entity({ name: 'rounds', schema: 'draws' })
export class DrawRoundsEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'number', type: 'integer' })
    number: number;

    @CreateDateColumn({ name: 'started_at', type: 'timestamptz' })
    startedAt: Date;

    @Column({ name: 'ended_at', type: 'timestamptz', nullable: true })
    endedAt: Date | null;
}
