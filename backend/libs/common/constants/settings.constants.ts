// Import enums.
import { BackgroundColor } from '../enums/settings/backgroundColor.enum';
import { NameStyle } from '../enums/settings/nameStyle.enum';

// [min, max] of every number setting. The DTO, the migration's check constraints and the frontend's steppers use the same values.
export const SETTINGS_LIMITS = {
    winnersPerBoard: [30, 50],
    number: [0, 999999],
    firePerSecond: [1, 20],
    nameDelaySeconds: [0, 6],
    darknessPercent: [0, 60],
} as const;

// What a fresh install draws with, and what POST /settings/reset goes back to.
export const DEFAULT_DRAW_SETTINGS = {
    winnersPerBoard: 50,
    minNumber: 0,
    maxNumber: 999999,
    noRepeat: true,
    firePerSecond: 5,
    nameDelaySeconds: 1,
    nameStyle: NameStyle.Stamp,
    backgroundColor: BackgroundColor.Red,
    darknessPercent: 22,
    sound: true,
    fireworks: true,
};
