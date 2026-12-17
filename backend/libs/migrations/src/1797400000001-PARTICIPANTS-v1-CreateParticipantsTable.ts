import { MigrationInterface, QueryRunner } from 'typeorm';

export class PARTICIPANTSv1CreateParticipantsTable1797400000001 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "participants"`);

        // The people who can be drawn. "code" is what the cards roll to (upper-case, at most 8 characters: one reel each). Sending a new
        // roster sets everyone left out of it inactive, so the draws that named them keep pointing at a real row.
        await queryRunner.query(`
            CREATE TABLE "participants"."participants" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "code" character varying(8) NOT NULL,
                "name" character varying(120) NOT NULL DEFAULT '',
                "is_active" boolean NOT NULL DEFAULT true,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_participants_id" PRIMARY KEY ("id"),
                CONSTRAINT "UQ_participants_code" UNIQUE ("code"),
                CONSTRAINT "CHK_participants_code_upper" CHECK ("code" = upper(btrim("code")) AND "code" <> '')
            )
        `);

        // Participants are set inactive, never deleted.
        await queryRunner.query(`
            CREATE FUNCTION "participants"."prevent_participant_delete"() RETURNS trigger AS $$
            BEGIN
                RAISE EXCEPTION 'Participants cannot be deleted; a new roster sets the ones left out inactive.';
            END;
            $$ LANGUAGE plpgsql
        `);
        await queryRunner.query(`
            CREATE TRIGGER "TRG_participants_prevent_delete" BEFORE DELETE ON "participants"."participants" FOR EACH ROW EXECUTE FUNCTION "participants"."prevent_participant_delete"()
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "participants"."participants"`);
        await queryRunner.query(`DROP FUNCTION "participants"."prevent_participant_delete"()`);
        await queryRunner.query(`DROP SCHEMA "participants"`);
    }
}
