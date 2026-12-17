import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

// Import enums.
import { PrizeTier } from '@libs/common/enums/prizes/prizeTier.enum';

// One row per prize tier, all six made by the migration. "name" is what the display shows for the tier (empty: the tier's own name).
@Entity({ name: 'prizes', schema: 'prizes' })
export class PrizesEntity {
    @PrimaryColumn({ name: 'tier', type: 'enum', enum: PrizeTier, enumName: 'prizes_tier_enum' })
    tier: PrizeTier;

    @Column({ name: 'sort_order', type: 'smallint' })
    sortOrder: number;

    @Column({ name: 'name', type: 'varchar', length: 80, default: '' })
    name: string;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
    updatedAt: Date;
}
