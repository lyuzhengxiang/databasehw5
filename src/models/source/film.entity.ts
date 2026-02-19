import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { LanguageEntity } from './language.entity';
import { FilmActorEntity } from './film-actor.entity';
import { FilmCategoryEntity } from './film-category.entity';
import { InventoryEntity } from './inventory.entity';

@Entity({ name: 'film' })
export class FilmEntity {
  @PrimaryColumn({ type: 'int' })
  film_id: number;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  rating: string | null;

  @Column({ type: 'int' })
  language_id: number;

  @Column({ type: 'int' })
  rental_duration: number;

  @Column({ type: 'decimal', precision: 4, scale: 2 })
  rental_rate: number;

  @Column({ type: 'int', nullable: true })
  length: number | null;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  replacement_cost: number;

  @Column({ type: 'year', nullable: true })
  release_year: number | null;

  @Column({ type: 'varchar', length: 54, nullable: true })
  special_features: string | null;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => LanguageEntity, (language) => language.films)
  @JoinColumn({ name: 'language_id' })
  language: LanguageEntity;

  @OneToMany(() => FilmActorEntity, (fa) => fa.film)
  film_actors: FilmActorEntity[];

  @OneToMany(() => FilmCategoryEntity, (fc) => fc.film)
  film_categories: FilmCategoryEntity[];

  @OneToMany(() => InventoryEntity, (inventory) => inventory.film)
  inventory: InventoryEntity[];
}
