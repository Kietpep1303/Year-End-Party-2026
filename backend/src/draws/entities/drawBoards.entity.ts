import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Import enums.
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// A board of up to 50 cards for one prize. The newest board of the open round for the prize on the stage is the one on the display.
@Entity({ name: 'boards', schema: 'draws' })
export class DrawBoardsEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    @Column({ name: 'round_id', type: 'uuid' })
    roundId: string;

    // The prize its cards win.
    @Column({ name: 'prize_tier', type: 'enum', enum: PrizeTier, enumName: 'prizes_tier_enum' })
    prizeTier: PrizeTier;

    // 1, 2, 3, ... among the prize's boards in the round.
    @Column({ name: 'number', type: 'integer' })
    number: number;

    // Winners of the prize in the round before this board: card k shows the index base + k + 1.
    @Column({ name: 'base', type: 'integer' })
    base: number;

    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
    createdAt: Date;
}
