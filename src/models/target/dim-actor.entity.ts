import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { BridgeFilmActorEntity } from './bridge-film-actor.entity';

@Entity({ name: 'dim_actor' })
export class DimActorEntity {
  @PrimaryGeneratedColumn({ type: 'integer' })
  actor_key: number;

  @Column({ type: 'integer', unique: true })
  actor_id: number;

  @Column({ type: 'varchar', length: 45 })
  first_name: string;

  @Column({ type: 'varchar', length: 45 })
  last_name: string;

  @Column({ type: 'datetime' })
  last_update: Date;

  @OneToMany(() => BridgeFilmActorEntity, (bfa) => bfa.actor)
  film_actors: BridgeFilmActorEntity[];
}
