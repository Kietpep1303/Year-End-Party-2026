import { MigrationInterface, QueryRunner } from 'typeorm';

export class PRIZESv1CreatePrizesTable1797400000002 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "prizes"`);
        await queryRunner.query(`CREATE TYPE "prizes"."prizes_tier_enum" AS ENUM ('Special', 'First', 'Second', 'Third', 'Fourth', 'Consolation')`);

        // One row per tier, all six made here and never added or removed. "name" is what the display shows for the tier; empty means
        // the tier's own name ("Special Prize").
        await queryRunner.query(`
            CREATE TABLE "prizes"."prizes" (
                "tier" "prizes"."prizes_tier_enum" NOT NULL,
                "sort_order" smallint NOT NULL,
                "name" character varying(80) NOT NULL DEFAULT '',
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_prizes_tier" PRIMARY KEY ("tier"),
                CONSTRAINT "UQ_prizes_sort_order" UNIQUE ("sort_order"),
                CONSTRAINT "CHK_prizes_name_trimmed" CHECK ("name" = btrim("name"))
            )
        `);
        await queryRunner.query(`
            INSERT INTO "prizes"."prizes" ("tier", "sort_order") VALUES
                ('Special', 1), ('First', 2), ('Second', 3), ('Third', 4), ('Fourth', 5), ('Consolation', 6)
        `);

        await queryRunner.query(`
            CREATE FUNCTION "prizes"."prevent_prize_delete"() RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'Prize tiers cannot be deleted.';
            END;
            $$ LANGUAGE plpgsql
        `);
        await queryRunner.query(`CREATE TRIGGER "TRG_prizes_prevent_delete" BEFORE DELETE ON "prizes"."prizes" FOR EACH ROW EXECUTE FUNCTION "prizes"."prevent_prize_delete"()`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "prizes"."prizes"`);
        await queryRunner.query(`DROP FUNCTION "prizes"."prevent_prize_delete"()`);
        await queryRunner.query(`DROP TYPE "prizes"."prizes_tier_enum"`);
        await queryRunner.query(`DROP SCHEMA "prizes"`);
    }
}
