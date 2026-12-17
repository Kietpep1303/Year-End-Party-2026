import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// A board of up to 50 cards. The newest board of the open round is the one on the display.
@Entity({ name: 'boards', schema: 'draws' })
export class DrawBoardsEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'round_id', type: 'uuid' })
    roundId: string;

    // 1, 2, 3, ... within the round.
    @Column({ name: 'number', type: 'integer' })
    number: number;

    // Winners of the round before this board: card k shows the index base + k + 1.
    @Column({ name: 'base', type: 'integer' })
    base: number;

    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
    createdAt: Date;
}
