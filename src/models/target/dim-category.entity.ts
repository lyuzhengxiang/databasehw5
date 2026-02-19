import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { BridgeFilmCategoryEntity } from './bridge-film-category.entity';

@Entity({ name: 'dim_category' })
export class DimCategoryEntity {
  @PrimaryGeneratedColumn({ type: 'integer' })
  category_key: number;

  @Column({ type: 'integer', unique: true })
  category_id: number;

  @Column({ type: 'varchar', length: 25 })
  name: string;

  @Column({ type: 'datetime' })
  last_update: Date;

  @OneToMany(() => BridgeFilmCategoryEntity, (bfc) => bfc.category)
  film_categories: BridgeFilmCategoryEntity[];
}
