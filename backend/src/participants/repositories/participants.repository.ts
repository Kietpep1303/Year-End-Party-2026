import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, Repository } from 'typeorm';

// Import entities.
import { ParticipantsEntity } from '@src/participants/entities/participants.entity';

// Import dtos.
import { GetListOfParticipantsRequestDto } from '@src/participants/dto/participantsRequest.dto';

// Import utils.
import { containsPattern } from '@libs/common/utils/text.util';
import { RosterEntry } from '@src/participants/utils/rosterParser.util';

// Rows per INSERT when a roster is saved (Postgres takes at most 65535 parameters in one statement).
const INSERT_CHUNK_SIZE = 1000;

const SORT_COLUMNS: Record<NonNullable<GetListOfParticipantsRequestDto['sortBy']>, string> = {
    code: 'participant.code',
    name: 'participant.name',
    department: 'participant.department',
    isActive: 'participant.isActive',
    createdAt: 'participant.createdAt',
    updatedAt: 'participant.updatedAt',
};

export type DrawableParticipant = Pick<ParticipantsEntity, 'id' | 'code' | 'name'>;

@Injectable()
export class ParticipantsRepository {
    constructor(@InjectRepository(ParticipantsEntity) private readonly participantsRepository: Repository<ParticipantsEntity>) {}

    // --- DRY methods ---
    private getRepository(manager?: EntityManager): Repository<ParticipantsEntity> {
        return manager ? manager.getRepository(ParticipantsEntity) : this.participantsRepository;
    }

    // --- Write methods ---
    async createParticipants(entries: RosterEntry[], manager: EntityManager): Promise<void> {
        for (let start = 0; start < entries.length; start += INSERT_CHUNK_SIZE) {
            await manager.insert(ParticipantsEntity, entries.slice(start, start + INSERT_CHUNK_SIZE));
        }
    }

    async createParticipant(data: Pick<ParticipantsEntity, 'code' | 'name' | 'department'>, manager: EntityManager): Promise<string> {
        const result = await manager.insert(ParticipantsEntity, data);
        return result.identifiers[0].id as string;
    }

    async updateParticipant(id: string, patch: Pick<Partial<ParticipantsEntity>, 'name' | 'department' | 'isActive'>, manager: EntityManager): Promise<void> {
        await manager.update(ParticipantsEntity, { id }, patch);
    }

    async deactivateParticipants(ids: string[], manager: EntityManager): Promise<void> {
        if (ids.length) await manager.update(ParticipantsEntity, { id: In(ids) }, { isActive: false });
    }

    // --- Lock methods ---
    // Lock a bare participant row. Returns false when there is none with this id.
    async lockParticipantById(id: string, manager: EntityManager): Promise<boolean> {
        const row = await manager.createQueryBuilder(ParticipantsEntity, 'participant').select('participant.id').where('participant.id = :id', { id }).setLock('pessimistic_write').getOne();
        return !!row;
    }

    // --- Read methods ---
    async getParticipantById(id: string, manager?: EntityManager): Promise<ParticipantsEntity | null> {
        return await this.getRepository(manager).findOne({ where: { id } });
    }

    async getParticipantByCode(code: string, manager?: EntityManager): Promise<ParticipantsEntity | null> {
        return await this.getRepository(manager).findOne({ where: { code } });
    }

    async getAllParticipants(manager?: EntityManager): Promise<ParticipantsEntity[]> {
        return await this.getRepository(manager).find({ order: { code: 'ASC' } });
    }

    // Everyone who can be drawn, in code order (the order does not matter to the draw: it picks at random).
    async getActiveParticipants(manager?: EntityManager): Promise<DrawableParticipant[]> {
        return await this.getRepository(manager).find({ select: { id: true, code: true, name: true }, where: { isActive: true }, order: { code: 'ASC' } });
    }

    async countActiveParticipants(manager?: EntityManager): Promise<number> {
        return await this.getRepository(manager).count({ where: { isActive: true } });
    }

    // Get a paginated list of participants (active only unless `isActive` says otherwise) with optional search and sorting.
    async getListOfParticipants(dto: GetListOfParticipantsRequestDto): Promise<{ data: ParticipantsEntity[]; total: number }> {
        const { page = 1, limit = 25, search, sortBy = 'code', sortOrder = 'asc', isActive = 'true' } = dto;

        const qb = this.participantsRepository.createQueryBuilder('participant');
        if (isActive !== 'all') qb.where('participant.isActive = :isActive', { isActive: isActive === 'true' });
        if (search) qb.andWhere('(participant.code ILIKE :search OR participant.name ILIKE :search OR participant.department ILIKE :search)', { search: containsPattern(search) });

        qb.orderBy(SORT_COLUMNS[sortBy], sortOrder === 'desc' ? 'DESC' : 'ASC', 'NULLS LAST').addOrderBy('participant.id', 'ASC');
        qb.skip((page - 1) * limit).take(limit);

        const [data, total] = await qb.getManyAndCount();

        return { data, total };
    }
}
