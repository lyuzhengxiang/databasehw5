import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { CountryEntity } from './country.entity';
import { AddressEntity } from './address.entity';

@Entity({ name: 'city' })
export class CityEntity {
  @PrimaryColumn({ type: 'int' })
  city_id: number;

  @Column({ type: 'varchar', length: 50 })
  city: string;

  @Column({ type: 'int' })
  country_id: number;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => CountryEntity, (country) => country.cities)
  @JoinColumn({ name: 'country_id' })
  country: CountryEntity;

  @OneToMany(() => AddressEntity, (address) => address.city)
  addresses: AddressEntity[];
}
