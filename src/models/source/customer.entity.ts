import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { AddressEntity } from './address.entity';
import { StoreEntity } from './store.entity';
import { RentalEntity } from './rental.entity';
import { PaymentEntity } from './payment.entity';

@Entity({ name: 'customer' })
export class CustomerEntity {
  @PrimaryColumn({ type: 'int' })
  customer_id: number;

  @Column({ type: 'varchar', length: 45 })
  first_name: string;

  @Column({ type: 'varchar', length: 45 })
  last_name: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  email: string | null;

  @Column({ type: 'int' })
  address_id: number;

  @Column({ type: 'tinyint' })
  active: number;

  @Column({ type: 'timestamp', nullable: true })
  create_date: Date;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => AddressEntity, (address) => address.customers)
  @JoinColumn({ name: 'address_id' })
  address: AddressEntity;

  @ManyToOne(() => StoreEntity, (store) => store.customers)
  @JoinColumn({ name: 'store_id' })
  store: StoreEntity;

  @OneToMany(() => RentalEntity, (rental) => rental.customer)
  rentals: RentalEntity[];

  @OneToMany(() => PaymentEntity, (payment) => payment.customer)
  payments: PaymentEntity[];
}
