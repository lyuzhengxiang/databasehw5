import { Entity, PrimaryColumn, Column, OneToMany } from 'typeorm';
import { FilmActorEntity } from './film-actor.entity';

@Entity({ name: 'actor' })
export class ActorEntity {
  @PrimaryColumn({ type: 'int' })
  actor_id: number;

  @Column({ type: 'varchar', length: 45 })
  first_name: string;

  @Column({ type: 'varchar', length: 45 })
  last_name: string;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @OneToMany(() => FilmActorEntity, (fa) => fa.actor)
  film_actors: FilmActorEntity[];
}
