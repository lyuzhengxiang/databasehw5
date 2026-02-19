import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { AddressEntity } from './address.entity';
import { StoreEntity } from './store.entity';
import { PaymentEntity } from './payment.entity';
import { RentalEntity } from './rental.entity';

@Entity({ name: 'staff' })
export class StaffEntity {
  @PrimaryColumn({ type: 'int' })
  staff_id: number;

  @Column({ type: 'varchar', length: 45 })
  first_name: string;

  @Column({ type: 'varchar', length: 45 })
  last_name: string;

  @Column({ type: 'int' })
  address_id: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  email: string | null;

  @Column({ type: 'int' })
  store_id: number;

  @Column({ type: 'tinyint' })
  active: number;

  @Column({ type: 'varchar', length: 16 })
  username: string;

  @Column({ type: 'varchar', length: 40, nullable: true })
  password: string | null;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => AddressEntity, (address) => address.staff)
  @JoinColumn({ name: 'address_id' })
  address: AddressEntity;

  @ManyToOne(() => StoreEntity, (store) => store.staff)
  @JoinColumn({ name: 'store_id' })
  store: StoreEntity;

  @OneToMany(() => PaymentEntity, (payment) => payment.staff)
  payments: PaymentEntity[];

  @OneToMany(() => RentalEntity, (rental) => rental.staff)
  rentals: RentalEntity[];
}
