import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { CustomerEntity } from './customer.entity';
import { StaffEntity } from './staff.entity';
import { RentalEntity } from './rental.entity';
import { StoreEntity } from './store.entity';

@Entity({ name: 'payment' })
export class PaymentEntity {
  @PrimaryColumn({ type: 'int' })
  payment_id: number;

  @Column({ type: 'int' })
  customer_id: number;

  @Column({ type: 'int' })
  staff_id: number;

  @Column({ type: 'int' })
  rental_id: number;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  amount: number;

  @Column({ type: 'datetime' })
  payment_date: Date;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => CustomerEntity, (customer) => customer.payments)
  @JoinColumn({ name: 'customer_id' })
  customer: CustomerEntity;

  @ManyToOne(() => StaffEntity, (staff) => staff.payments)
  @JoinColumn({ name: 'staff_id' })
  staff: StaffEntity;

  @ManyToOne(() => RentalEntity, (rental) => rental.payments)
  @JoinColumn({ name: 'rental_id' })
  rental: RentalEntity;

  @ManyToOne(() => StoreEntity, (store) => store.payments)
  @JoinColumn({ name: 'staff_id' })
  store: StoreEntity;
}
