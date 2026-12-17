import { MigrationInterface, QueryRunner } from 'typeorm';

export class SETTINGSv1CreateDrawSettingsTable1797400000003 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "settings"`);
        await queryRunner.query(`CREATE TYPE "settings"."draw_settings_name_style_enum" AS ENUM ('Stamp', 'Rise', 'Type', 'Flip', 'Mix')`);

        // The one row of draw settings (id is always 1). The limits match SETTINGS_LIMITS in libs/common/constants/settings.constants.ts.
        // min_number..max_number is the range drawn from while the roster is empty.
        await queryRunner.query(`
            CREATE TABLE "settings"."draw_settings" (
                "id" smallint NOT NULL DEFAULT 1,
                "winners_per_board" smallint NOT NULL,
                "min_number" integer NOT NULL,
                "max_number" integer NOT NULL,
                "no_repeat" boolean NOT NULL,
                "fire_per_second" smallint NOT NULL,
                "name_delay_seconds" smallint NOT NULL,
                "name_style" "settings"."draw_settings_name_style_enum" NOT NULL,
                "darkness_percent" smallint NOT NULL,
                "sound" boolean NOT NULL,
                "fireworks" boolean NOT NULL,
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_draw_settings_id" PRIMARY KEY ("id"),
                CONSTRAINT "CHK_draw_settings_single_row" CHECK ("id" = 1),
                CONSTRAINT "CHK_draw_settings_winners_per_board" CHECK ("winners_per_board" BETWEEN 30 AND 50),
                CONSTRAINT "CHK_draw_settings_number_range" CHECK ("min_number" BETWEEN 0 AND 999999 AND "max_number" BETWEEN 0 AND 999999 AND "min_number" <= "max_number"),
                CONSTRAINT "CHK_draw_settings_fire_per_second" CHECK ("fire_per_second" BETWEEN 1 AND 20),
                CONSTRAINT "CHK_draw_settings_name_delay_seconds" CHECK ("name_delay_seconds" BETWEEN 0 AND 6),
                CONSTRAINT "CHK_draw_settings_darkness_percent" CHECK ("darkness_percent" BETWEEN 0 AND 60)
            )
        `);
        await queryRunner.query(`
            INSERT INTO "settings"."draw_settings"
                ("winners_per_board", "min_number", "max_number", "no_repeat", "fire_per_second", "name_delay_seconds", "name_style", "darkness_percent", "sound", "fireworks")
            VALUES (50, 0, 999999, true, 5, 1, 'Stamp', 22, true, true)
        `);

        await queryRunner.query(`
            CREATE FUNCTION "settings"."prevent_draw_settings_delete"() RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'The draw settings row cannot be deleted; reset it instead.';
            END;
            $$ LANGUAGE plpgsql
        `);
        await queryRunner.query(
            `CREATE TRIGGER "TRG_draw_settings_prevent_delete" BEFORE DELETE ON "settings"."draw_settings" FOR EACH ROW EXECUTE FUNCTION "settings"."prevent_draw_settings_delete"()`,
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "settings"."draw_settings"`);
        await queryRunner.query(`DROP FUNCTION "settings"."prevent_draw_settings_delete"()`);
        await queryRunner.query(`DROP TYPE "settings"."draw_settings_name_style_enum"`);
        await queryRunner.query(`DROP SCHEMA "settings"`);
    }
}
