import { Entity, PrimaryColumn, Column, OneToMany } from 'typeorm';
import { FilmEntity } from './film.entity';

@Entity({ name: 'language' })
export class LanguageEntity {
  @PrimaryColumn({ type: 'int' })
  language_id: number;

  @Column({ type: 'varchar', length: 20 })
  name: string;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @OneToMany(() => FilmEntity, (film) => film.language)
  films: FilmEntity[];
}
