import { EntityManager } from 'typeorm';

// Serialise every transaction that locks the same key until this one ends (Postgres transaction-level advisory lock).
// For rules about rows that do not exist yet (a unique code or name on create), where there is no row to lock with
// FOR UPDATE. Build the key from the table and the normalised value, e.g. lockKey(manager, 'locations.code', code), so
// two creates of the same value run one after the other and the second sees the first.
export async function lockKey(manager: EntityManager, ...parts: string[]): Promise<void> {
    await manager.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [parts.join(':')]);
}

// The shared form of lockKey: transactions that share the key run together, and wait only for one that locks it with lockKey.
export async function lockKeyShared(manager: EntityManager, ...parts: string[]): Promise<void> {
    await manager.query('SELECT pg_advisory_xact_lock_shared(hashtextextended($1, 0))', [parts.join(':')]);
}
