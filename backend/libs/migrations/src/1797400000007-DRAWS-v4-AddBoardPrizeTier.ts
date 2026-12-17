import { MigrationInterface, QueryRunner } from 'typeorm';

export class DRAWSv4AddBoardPrizeTier1797400000007 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Each board draws one prize, and a prize's boards are numbered on their own (the fourth prize starts at board 1 again).
        // Boards that already exist were drawn for the consolation prize, the only prize the draw page drew so far.
        await queryRunner.query(`ALTER TABLE "draws"."boards" ADD COLUMN "prize_tier" "prizes"."prizes_tier_enum" NOT NULL DEFAULT 'Consolation'`);
        await queryRunner.query(`ALTER TABLE "draws"."boards" ALTER COLUMN "prize_tier" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "draws"."boards" DROP CONSTRAINT "UQ_boards_round_id_number"`);
        await queryRunner.query(`ALTER TABLE "draws"."boards" ADD CONSTRAINT "UQ_boards_round_id_prize_tier_number" UNIQUE ("round_id", "prize_tier", "number")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "draws"."boards" DROP CONSTRAINT "UQ_boards_round_id_prize_tier_number"`);
        await queryRunner.query(`ALTER TABLE "draws"."boards" ADD CONSTRAINT "UQ_boards_round_id_number" UNIQUE ("round_id", "number")`);
        await queryRunner.query(`ALTER TABLE "draws"."boards" DROP COLUMN "prize_tier"`);
    }
}
