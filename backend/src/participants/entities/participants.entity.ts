import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

// One person who can be drawn. Sending a new roster sets the people left out of it inactive; they are never deleted.
@Entity({ name: 'participants', schema: 'participants' })
export class ParticipantsEntity {
    @PrimaryGeneratedColumn('uuid', { name: 'id' })
    id: string;

    // What the card rolls to: upper-case, at most 8 characters (one reel each).
    @Column({ name: 'code', type: 'varchar', length: 8 })
    code: string;

    @Column({ name: 'name', type: 'varchar', length: 120, default: '' })
    name: string;

    // The department ("Dept" on the participants sheet); empty when not known.
    @Column({ name: 'department', type: 'varchar', length: 120, default: '' })
    department: string;

    @Column({ name: 'is_active', type: 'boolean', default: true })
    isActive: boolean;

    @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
    updatedAt: Date;
}
