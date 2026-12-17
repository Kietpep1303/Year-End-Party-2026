import { execSync } from 'child_process';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { Client } from 'pg';

// Creates a fresh test database and migrates it. The database name must end in `_test`, because it is dropped on every run.
export default async function globalSetup(): Promise<void> {
    dotenv.config({ path: path.join(process.cwd(), '.env') });

    const testDatabase = process.env.TEST_DB_DATABASE ?? `${process.env.DB_DATABASE}_test`;
    if (!/_test$/.test(testDatabase)) throw new Error(`Refusing to run e2e tests on "${testDatabase}": the database name must end with "_test".`);

    const admin = new Client({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
        database: 'postgres',
    });
    await admin.connect();
    try {
        await admin.query(`DROP DATABASE IF EXISTS "${testDatabase}" WITH (FORCE)`);
        await admin.query(`CREATE DATABASE "${testDatabase}"`);
    } finally {
        await admin.end();
    }

    // Everything started after this point (the app, the migrations) reads these.
    process.env.DB_DATABASE = testDatabase;
    process.env.DB_LOGGING = 'false';
    process.env.NODE_ENV = 'test';

    // The project's own migration script, in a child process so it picks up the test database from the environment.
    execSync('npx ts-node -r tsconfig-paths/register libs/migrations/scripts/runMigrations.ts', { cwd: process.cwd(), env: process.env, stdio: 'pipe' });
}
