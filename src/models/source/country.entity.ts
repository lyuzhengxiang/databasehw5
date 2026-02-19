import { Entity, PrimaryColumn, Column, OneToMany } from 'typeorm';
import { CityEntity } from './city.entity';

@Entity({ name: 'country' })
export class CountryEntity {
  @PrimaryColumn({ type: 'int' })
  country_id: number;

  @Column({ type: 'varchar', length: 50 })
  country: string;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @OneToMany(() => CityEntity, (city) => city.country)
  cities: CityEntity[];
}
