import { Entity, PrimaryColumn, Column, OneToMany } from 'typeorm';
import { FilmCategoryEntity } from './film-category.entity';

@Entity({ name: 'category' })
export class CategoryEntity {
  @PrimaryColumn({ type: 'int' })
  category_id: number;

  @Column({ type: 'varchar', length: 25 })
  name: string;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @OneToMany(() => FilmCategoryEntity, (fc) => fc.category)
  film_categories: FilmCategoryEntity[];
}
