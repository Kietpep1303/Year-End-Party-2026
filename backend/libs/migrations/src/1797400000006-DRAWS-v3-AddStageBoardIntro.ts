import { MigrationInterface, QueryRunner } from 'typeorm';

export class DRAWSv3AddStageBoardIntro1797400000006 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // The page before a board ("BẢNG 02 · 50 NGƯỜI TRÚNG") is on the display instead of the board; a stage that already exists
        // keeps its board on screen.
        await queryRunner.query(`ALTER TABLE "draws"."stage" ADD COLUMN "board_intro" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "draws"."stage" DROP COLUMN "board_intro"`);
    }
}
