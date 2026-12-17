import { MigrationInterface, QueryRunner } from 'typeorm';

export class DRAWSv2AddStageShowCue1797400000005 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // The scene on the display (the show before the draw): Board is the draw itself, so a stage that already exists stays on it.
        // show_cue_at is when the scene last started; show_paused holds it on its frame.
        await queryRunner.query(`CREATE TYPE "draws"."stage_show_cue_enum" AS ENUM ('Background', 'Logo', 'GiftBox', 'GiftOpen', 'Prize', 'Board')`);
        await queryRunner.query(`
            ALTER TABLE "draws"."stage"
                ADD COLUMN "show_cue" "draws"."stage_show_cue_enum" NOT NULL DEFAULT 'Board',
                ADD COLUMN "show_cue_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                ADD COLUMN "show_paused" boolean NOT NULL DEFAULT false
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "draws"."stage" DROP COLUMN "show_paused", DROP COLUMN "show_cue_at", DROP COLUMN "show_cue"`);
        await queryRunner.query(`DROP TYPE "draws"."stage_show_cue_enum"`);
    }
}
