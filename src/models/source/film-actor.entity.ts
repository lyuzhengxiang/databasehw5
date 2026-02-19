import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { FilmEntity } from './film.entity';
import { ActorEntity } from './actor.entity';

@Entity({ name: 'film_actor' })
export class FilmActorEntity {
  @PrimaryColumn({ type: 'int' })
  actor_id: number;

  @PrimaryColumn({ type: 'int' })
  film_id: number;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => FilmEntity, (film) => film.film_actors)
  @JoinColumn({ name: 'film_id' })
  film: FilmEntity;

  @ManyToOne(() => ActorEntity, (actor) => actor.film_actors)
  @JoinColumn({ name: 'actor_id' })
  actor: ActorEntity;
}
