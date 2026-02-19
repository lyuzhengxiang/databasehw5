import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { BridgeFilmActorEntity } from './bridge-film-actor.entity';
import { BridgeFilmCategoryEntity } from './bridge-film-category.entity';

@Entity({ name: 'dim_film' })
export class DimFilmEntity {
  @PrimaryGeneratedColumn({ type: 'integer' })
  film_key: number;

  @Column({ type: 'integer', unique: true })
  film_id: number;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  rating: string | null;

  @Column({ type: 'integer', nullable: true })
  length: number | null;

  @Column({ type: 'varchar', length: 20 })
  language: string;

  @Column({ type: 'integer', nullable: true })
  release_year: number | null;

  @Column({ type: 'datetime' })
  last_update: Date;

  @OneToMany(() => BridgeFilmActorEntity, (bfa) => bfa.film)
  film_actors: BridgeFilmActorEntity[];

  @OneToMany(() => BridgeFilmCategoryEntity, (bfc) => bfc.film)
  film_categories: BridgeFilmCategoryEntity[];
}
