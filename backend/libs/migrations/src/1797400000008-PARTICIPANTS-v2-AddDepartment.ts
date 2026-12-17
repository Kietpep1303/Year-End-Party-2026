import { MigrationInterface, QueryRunner } from 'typeorm';

export class PARTICIPANTSv2AddDepartment1797400000008 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // The participant's department (Dept column of the participants sheet); empty when not known.
        await queryRunner.query(`ALTER TABLE "participants"."participants" ADD COLUMN "department" character varying(120) NOT NULL DEFAULT ''`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participants"."participants" DROP COLUMN "department"`);
    }
}
