import { MigrationInterface, QueryRunner } from 'typeorm';

export class SETTINGSv2AddBackgroundColor1797400000009 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // The colour of the display's background: the event's red, or steel grey. A prize's own scene may still turn it (Scene 05).
        await queryRunner.query(`CREATE TYPE "settings"."draw_settings_background_color_enum" AS ENUM ('Red', 'Steel')`);
        await queryRunner.query(`ALTER TABLE "settings"."draw_settings" ADD COLUMN "background_color" "settings"."draw_settings_background_color_enum" NOT NULL DEFAULT 'Red'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "settings"."draw_settings" DROP COLUMN "background_color"`);
        await queryRunner.query(`DROP TYPE "settings"."draw_settings_background_color_enum"`);
    }
}
