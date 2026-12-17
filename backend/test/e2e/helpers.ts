import { INestApplication } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';

import { AppModule } from '@src/app.module';
import { configureApp } from '@src/app.setup';

export interface ApiResponse {
    status: number;
    json: any;
}

export class TestContext {
    constructor(
        readonly app: INestApplication,
        readonly db: Client,
        readonly baseUrl: string,
    ) {}

    async call(method: string, path: string, body?: unknown): Promise<ApiResponse> {
        const response = await fetch(`${this.baseUrl}/api/v1${path}`, {
            method,
            headers: body === undefined ? {} : { 'content-type': 'application/json' },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        const text = await response.text();
        return { status: response.status, json: text ? JSON.parse(text) : null };
    }

    async count(sql: string, params: unknown[] = []): Promise<number> {
        return Number((await this.db.query(sql, params)).rows[0].count);
    }

    // Put the draw back to a fresh install: no draws, no participants, default settings and prize names, the stage as the migration made it.
    // The tables refuse DELETE (nothing is ever deleted in the app), so the tests empty them with TRUNCATE.
    async resetDatabase(): Promise<void> {
        await this.db.query(`TRUNCATE "draws"."rerolls", "draws"."cells", "draws"."boards", "draws"."rounds", "participants"."participants"`);
        await this.db.query(`UPDATE "draws"."stage" SET "header_visible" = true, "board_visible" = true, "prize_tier" = 'Special', "reroll_phase" = NULL, "reroll_positions" = '{}', "show_cue" = 'Board', "show_paused" = false`);
        await this.db.query(`UPDATE "prizes"."prizes" SET "name" = ''`);
        await this.call('POST', '/settings/reset');
    }

    // Skip the board's wipe, so the next shot fires at once.
    async skipWipe(): Promise<void> {
        await this.db.query(`UPDATE "draws"."stage" SET "board_shown_at" = now() - interval '1 minute'`);
    }

    async close(): Promise<void> {
        await this.db.end();
        await this.app.close();
    }
}

// Boot the real application, with the same pipes and filters as production, on a random port.
export async function startApp(): Promise<TestContext> {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.listen(0, '127.0.0.1');

    const db = new Client({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_DATABASE,
    });
    await db.connect();

    return new TestContext(app, db, await app.getUrl());
}

export const statuses = (responses: ApiResponse[]): string[] => responses.map((response) => `${response.status}:${response.json?.errorCode ?? ''}`);
