// Import entities.
import { ParticipantsEntity } from '@src/participants/entities/participants.entity';

// Import utils.
import { RosterEntry } from '@src/participants/utils/rosterParser.util';

export interface RosterChanges {
    toCreate: RosterEntry[];
    toUpdate: { id: string; name: string }[];
    toDeactivate: string[];
}

// What saving `entries` as the whole roster changes: new codes are created; known codes get the new name and are active again;
// active codes left out are set inactive. Codes already as sent are left alone.
export function planRosterChanges(existing: Pick<ParticipantsEntity, 'id' | 'code' | 'name' | 'isActive'>[], entries: RosterEntry[]): RosterChanges {
    const existingByCode = new Map(existing.map((participant) => [participant.code, participant]));
    const sentCodes = new Set(entries.map((entry) => entry.code));
    const changes: RosterChanges = { toCreate: [], toUpdate: [], toDeactivate: [] };

    for (const entry of entries) {
        const participant = existingByCode.get(entry.code);
        if (!participant) changes.toCreate.push(entry);
        else if (participant.name !== entry.name || !participant.isActive) changes.toUpdate.push({ id: participant.id, name: entry.name });
    }

    for (const participant of existing) {
        if (participant.isActive && !sentCodes.has(participant.code)) changes.toDeactivate.push(participant.id);
    }

    return changes;
}
