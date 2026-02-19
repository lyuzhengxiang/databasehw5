import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { CityEntity } from './city.entity';
import { StoreEntity } from './store.entity';
import { CustomerEntity } from './customer.entity';
import { StaffEntity } from './staff.entity';

@Entity({ name: 'address' })
export class AddressEntity {
  @PrimaryColumn({ type: 'int' })
  address_id: number;

  @Column({ type: 'varchar', length: 50 })
  address: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  address2: string | null;

  @Column({ type: 'varchar', length: 20 })
  district: string;

  @Column({ type: 'int' })
  city_id: number;

  @Column({ type: 'varchar', length: 10 })
  postal_code: string;

  @Column({ type: 'varchar', length: 20 })
  phone: string;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => CityEntity, (city) => city.addresses)
  @JoinColumn({ name: 'city_id' })
  city: CityEntity;

  @OneToMany(() => StoreEntity, (store) => store.address)
  stores: StoreEntity[];

  @OneToMany(() => CustomerEntity, (customer) => customer.address)
  customers: CustomerEntity[];

  @OneToMany(() => StaffEntity, (staff) => staff.address)
  staff: StaffEntity[];
}
