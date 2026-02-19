import { Entity, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { DimFilmEntity } from './dim-film.entity';
import { DimActorEntity } from './dim-actor.entity';

@Entity({ name: 'bridge_film_actor' })
export class BridgeFilmActorEntity {
  @PrimaryColumn({ type: 'integer' })
  film_key: number;

  @PrimaryColumn({ type: 'integer' })
  actor_key: number;

  @ManyToOne(() => DimFilmEntity, (film) => film.film_actors)
  @JoinColumn({ name: 'film_key' })
  film: DimFilmEntity;

  @ManyToOne(() => DimActorEntity, (actor) => actor.film_actors)
  @JoinColumn({ name: 'actor_key' })
  actor: DimActorEntity;
}
