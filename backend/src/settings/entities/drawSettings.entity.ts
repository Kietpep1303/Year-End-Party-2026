import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

// Import enums.
import { BackgroundColor } from '@libs/common/enums/settings/backgroundColor.enum';
import { NameStyle } from '@libs/common/enums/settings/nameStyle.enum';

// The one row of draw settings (id 1). Limits: SETTINGS_LIMITS (libs/common/constants/settings.constants.ts) and the table's checks.
@Entity({ name: 'draw_settings', schema: 'settings' })
export class DrawSettingsEntity {
    @PrimaryColumn({ name: 'id', type: 'smallint' })
    id: number;

    // Cards on each new board.
    @Column({ name: 'winners_per_board', type: 'smallint' })
    winnersPerBoard: number;

    // The range drawn from while the roster is empty. Numbers are shown with as many digits as max_number has.
    @Column({ name: 'min_number', type: 'integer' })
    minNumber: number;

    @Column({ name: 'max_number', type: 'integer' })
    maxNumber: number;

    // A winner of the round (and anyone rerolled out of it) is not drawn again until the results are cleared.
    @Column({ name: 'no_repeat', type: 'boolean' })
    noRepeat: boolean;

    // Cards fired per second while the fire key is held.
    @Column({ name: 'fire_per_second', type: 'smallint' })
    firePerSecond: number;

    // Seconds between a card's code stopping and its name coming in.
    @Column({ name: 'name_delay_seconds', type: 'smallint' })
    nameDelaySeconds: number;

    @Column({ name: 'name_style', type: 'enum', enum: NameStyle, enumName: 'draw_settings_name_style_enum' })
    nameStyle: NameStyle;

    // The colour of the display's background.
    @Column({
        name: 'background_color',
        type: 'enum',
        enum: BackgroundColor,
        enumName: 'draw_settings_background_color_enum',
    })
    backgroundColor: BackgroundColor;

    // How much the display's background is darkened.
    @Column({ name: 'darkness_percent', type: 'smallint' })
    darknessPercent: number;

    @Column({ name: 'sound', type: 'boolean' })
    sound: boolean;

    @Column({ name: 'fireworks', type: 'boolean' })
    fireworks: boolean;

    @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
    updatedAt: Date;
}
