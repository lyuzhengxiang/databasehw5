import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { FilmEntity } from './film.entity';
import { CategoryEntity } from './category.entity';

@Entity({ name: 'film_category' })
export class FilmCategoryEntity {
  @PrimaryColumn({ type: 'int' })
  film_id: number;

  @PrimaryColumn({ type: 'int' })
  category_id: number;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => FilmEntity, (film) => film.film_categories)
  @JoinColumn({ name: 'film_id' })
  film: FilmEntity;

  @ManyToOne(() => CategoryEntity, (category) => category.film_categories)
  @JoinColumn({ name: 'category_id' })
  category: CategoryEntity;
}
