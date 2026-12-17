import { randomInt } from 'crypto';

// Import repositories.
import { DrawableParticipant } from '@src/participants/repositories/participants.repository';

// Import entities.
import { DrawCellsEntity } from '@src/draws/entities/drawCells.entity';

// Who a card rolls to: a participant, or a number while the roster is empty.
export type DrawWinner = Pick<DrawCellsEntity, 'participantId' | 'numberValue' | 'code' | 'name'>;

// Who may not be picked: participants by id, numbers by value.
export interface DrawExclusions {
    participantIds: Set<string>;
    numbers: Set<number>;
}

export interface NumberRange {
    min: number;
    max: number;
}

// Below this many free numbers they are listed and shuffled; above it, numbers are drawn at random until a free one comes up.
const NUMBER_LIST_LIMIT = 20000;

// Up to `count` items of `pool` in random order, each at most once (a partial Fisher-Yates shuffle on a copy, cryptographic random).
export function pickRandom<T>(pool: readonly T[], count: number): T[] {
    const items = [...pool];
    const picked = Math.min(count, items.length);
    for (let i = 0; i < picked; i++) {
        const j = i + randomInt(items.length - i);
        [items[i], items[j]] = [items[j], items[i]];
    }
    return items.slice(0, picked);
}

// A number as the card shows it: as many digits as the highest number of the range ("000042" for 0..999999).
export function formatDrawNumber(value: number, max: number): string {
    return String(value).padStart(String(max).length, '0');
}

export function pickParticipants(participants: readonly DrawableParticipant[], count: number, excluded: DrawExclusions): DrawWinner[] {
    const pool = participants.filter((participant) => !excluded.participantIds.has(participant.id));
    return pickRandom(pool, count).map((participant) => ({ participantId: participant.id, numberValue: null, code: participant.code, name: participant.name }));
}

export function pickNumbers(range: NumberRange, count: number, excluded: DrawExclusions): DrawWinner[] {
    const { min, max } = range;
    const takenInRange = [...excluded.numbers].filter((value) => value >= min && value <= max).length;
    const free = max - min + 1 - takenInRange;
    let values: number[];

    if (free <= NUMBER_LIST_LIMIT) {
        const freeValues: number[] = [];
        for (let value = min; value <= max; value++) if (!excluded.numbers.has(value)) freeValues.push(value);
        values = pickRandom(freeValues, count);
    } else {
        // Plenty of free numbers: a random draw is free at least NUMBER_LIST_LIMIT / 1000000 of the time, so this ends quickly.
        const chosen = new Set<number>();
        while (chosen.size < count) {
            const value = min + randomInt(max - min + 1);
            if (!excluded.numbers.has(value)) chosen.add(value);
        }
        values = [...chosen];
    }

    return values.map((value) => ({ participantId: null, numberValue: value, code: formatDrawNumber(value, max), name: '' }));
}

// Pick from the roster when it has anyone active, otherwise from the number range.
export function pickWinners(participants: readonly DrawableParticipant[], range: NumberRange, count: number, excluded: DrawExclusions): DrawWinner[] {
    return participants.length ? pickParticipants(participants, count, excluded) : pickNumbers(range, count, excluded);
}

// The exclusions that keep these winners from being picked.
export function exclusionsOf(winners: readonly Pick<DrawWinner, 'participantId' | 'numberValue'>[]): DrawExclusions {
    const exclusions: DrawExclusions = { participantIds: new Set(), numbers: new Set() };
    for (const winner of winners) {
        if (winner.participantId) exclusions.participantIds.add(winner.participantId);
        if (winner.numberValue !== null) exclusions.numbers.add(winner.numberValue);
    }
    return exclusions;
}
