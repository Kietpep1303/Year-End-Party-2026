import { MigrationInterface, QueryRunner } from 'typeorm';

export class DRAWSv1CreateDrawsTables1797400000004 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "draws"`);
        await queryRunner.query(`CREATE TYPE "draws"."stage_reroll_phase_enum" AS ENUM ('Rolling', 'Stopping')`);

        // A round runs from one "clear results" to the next. "No repeat" looks at the winners of the open round only. At most one round is
        // open (ended_at is null).
        await queryRunner.query(`
            CREATE TABLE "draws"."rounds" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "number" integer NOT NULL,
                "started_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "ended_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_rounds_id" PRIMARY KEY ("id"),
                CONSTRAINT "UQ_rounds_number" UNIQUE ("number")
            )
        `);
        await queryRunner.query(`CREATE UNIQUE INDEX "UQ_rounds_open" ON "draws"."rounds" ((true)) WHERE "ended_at" IS NULL`);

        // A board of up to 50 cards. "base" is how many winners the round had before this board, so its cards are numbered on from there.
        await queryRunner.query(`
            CREATE TABLE "draws"."boards" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "round_id" uuid NOT NULL,
                "number" integer NOT NULL,
                "base" integer NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_boards_id" PRIMARY KEY ("id"),
                CONSTRAINT "UQ_boards_round_id_number" UNIQUE ("round_id", "number"),
                CONSTRAINT "FK_boards_round_id" FOREIGN KEY ("round_id") REFERENCES "draws"."rounds"("id")
            )
        `);

        // One card of a board: who it rolls to (a participant, or a number while the roster is empty), picked when the board is made and
        // kept secret until the card is fired (revealed_at). prize_tier is the tier on screen when it was fired.
        await queryRunner.query(`
            CREATE TABLE "draws"."cells" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "board_id" uuid NOT NULL,
                "position" smallint NOT NULL,
                "participant_id" uuid,
                "number_value" integer,
                "code" character varying(8) NOT NULL,
                "name" character varying(120) NOT NULL DEFAULT '',
                "revealed_at" TIMESTAMP WITH TIME ZONE,
                "prize_tier" "prizes"."prizes_tier_enum",
                "reroll_count" smallint NOT NULL DEFAULT 0,
                CONSTRAINT "PK_cells_id" PRIMARY KEY ("id"),
                CONSTRAINT "UQ_cells_board_id_position" UNIQUE ("board_id", "position"),
                CONSTRAINT "FK_cells_board_id" FOREIGN KEY ("board_id") REFERENCES "draws"."boards"("id"),
                CONSTRAINT "FK_cells_participant_id" FOREIGN KEY ("participant_id") REFERENCES "participants"."participants"("id"),
                CONSTRAINT "CHK_cells_position" CHECK ("position" BETWEEN 0 AND 49),
                CONSTRAINT "CHK_cells_one_source" CHECK (("participant_id" IS NULL) <> ("number_value" IS NULL)),
                CONSTRAINT "CHK_cells_tier_when_revealed" CHECK (("revealed_at" IS NULL) = ("prize_tier" IS NULL))
            )
        `);

        // A winner who did not come up, and who took the card instead. Append-only: the history of every reroll.
        await queryRunner.query(`
            CREATE TABLE "draws"."rerolls" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "board_id" uuid NOT NULL,
                "position" smallint NOT NULL,
                "old_participant_id" uuid,
                "old_number_value" integer,
                "old_code" character varying(8) NOT NULL,
                "old_name" character varying(120) NOT NULL,
                "new_participant_id" uuid,
                "new_number_value" integer,
                "new_code" character varying(8) NOT NULL,
                "new_name" character varying(120) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT clock_timestamp(),
                CONSTRAINT "PK_rerolls_id" PRIMARY KEY ("id"),
                CONSTRAINT "FK_rerolls_board_id" FOREIGN KEY ("board_id") REFERENCES "draws"."boards"("id"),
                CONSTRAINT "FK_rerolls_old_participant_id" FOREIGN KEY ("old_participant_id") REFERENCES "participants"."participants"("id"),
                CONSTRAINT "FK_rerolls_new_participant_id" FOREIGN KEY ("new_participant_id") REFERENCES "participants"."participants"("id"),
                CONSTRAINT "CHK_rerolls_old_one_source" CHECK (("old_participant_id" IS NULL) <> ("old_number_value" IS NULL)),
                CONSTRAINT "CHK_rerolls_new_one_source" CHECK (("new_participant_id" IS NULL) <> ("new_number_value" IS NULL))
            )
        `);
        await queryRunner.query(`CREATE INDEX "IDX_rerolls_board_id" ON "draws"."rerolls" ("board_id")`);

        // What the display shows right now (one row, id 1): header and board in or out, the prize tier, and the reroll running.
        // board_shown_at is when the board last came in; no card is fired until its wipe is over.
        await queryRunner.query(`
            CREATE TABLE "draws"."stage" (
                "id" smallint NOT NULL DEFAULT 1,
                "header_visible" boolean NOT NULL DEFAULT true,
                "board_visible" boolean NOT NULL DEFAULT true,
                "prize_tier" "prizes"."prizes_tier_enum" NOT NULL DEFAULT 'Special',
                "reroll_phase" "draws"."stage_reroll_phase_enum",
                "reroll_positions" smallint[] NOT NULL DEFAULT '{}',
                "board_shown_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_stage_id" PRIMARY KEY ("id"),
                CONSTRAINT "CHK_stage_single_row" CHECK ("id" = 1),
                CONSTRAINT "CHK_stage_reroll" CHECK (("reroll_phase" IS NULL) = (cardinality("reroll_positions") = 0))
            )
        `);
        await queryRunner.query(`INSERT INTO "draws"."stage" ("id") VALUES (1)`);

        // Nothing of a draw is ever deleted; reroll history is never changed either.
        await queryRunner.query(`
            CREATE FUNCTION "draws"."prevent_delete"() RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'Draw records cannot be deleted (%).', TG_TABLE_NAME;
            END;
            $$ LANGUAGE plpgsql
        `);
        await queryRunner.query(`
            CREATE FUNCTION "draws"."prevent_change"() RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'Rerolls are append-only.';
            END;
            $$ LANGUAGE plpgsql
        `);
        for (const table of ['rounds', 'boards', 'cells', 'stage']) {
            await queryRunner.query(`CREATE TRIGGER "TRG_${table}_prevent_delete" BEFORE DELETE ON "draws"."${table}" FOR EACH ROW EXECUTE FUNCTION "draws"."prevent_delete"()`);
        }
        await queryRunner.query(`CREATE TRIGGER "TRG_rerolls_prevent_change" BEFORE UPDATE OR DELETE ON "draws"."rerolls" FOR EACH ROW EXECUTE FUNCTION "draws"."prevent_change"()`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "draws"."stage"`);
        await queryRunner.query(`DROP TABLE "draws"."rerolls"`);
        await queryRunner.query(`DROP TABLE "draws"."cells"`);
        await queryRunner.query(`DROP TABLE "draws"."boards"`);
        await queryRunner.query(`DROP TABLE "draws"."rounds"`);
        await queryRunner.query(`DROP FUNCTION "draws"."prevent_change"()`);
        await queryRunner.query(`DROP FUNCTION "draws"."prevent_delete"()`);
        await queryRunner.query(`DROP TYPE "draws"."stage_reroll_phase_enum"`);
        await queryRunner.query(`DROP SCHEMA "draws"`);
    }
}
