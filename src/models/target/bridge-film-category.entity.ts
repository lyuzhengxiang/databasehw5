import { Entity, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { DimFilmEntity } from './dim-film.entity';
import { DimCategoryEntity } from './dim-category.entity';

@Entity({ name: 'bridge_film_category' })
export class BridgeFilmCategoryEntity {
  @PrimaryColumn({ type: 'integer' })
  film_key: number;

  @PrimaryColumn({ type: 'integer' })
  category_key: number;

  @ManyToOne(() => DimFilmEntity, (film) => film.film_categories)
  @JoinColumn({ name: 'film_key' })
  film: DimFilmEntity;

  @ManyToOne(() => DimCategoryEntity, (category) => category.film_categories)
  @JoinColumn({ name: 'category_key' })
  category: DimCategoryEntity;
}
