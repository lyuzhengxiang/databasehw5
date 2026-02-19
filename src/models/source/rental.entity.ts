import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { InventoryEntity } from './inventory.entity';
import { CustomerEntity } from './customer.entity';
import { StaffEntity } from './staff.entity';
import { PaymentEntity } from './payment.entity';

@Entity({ name: 'rental' })
export class RentalEntity {
  @PrimaryColumn({ type: 'int' })
  rental_id: number;

  @Column({ type: 'datetime' })
  rental_date: Date;

  @Column({ type: 'int' })
  inventory_id: number;

  @Column({ type: 'int' })
  customer_id: number;

  @Column({ type: 'datetime', nullable: true })
  return_date: Date | null;

  @Column({ type: 'int' })
  staff_id: number;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => InventoryEntity, (inventory) => inventory.rentals)
  @JoinColumn({ name: 'inventory_id' })
  inventory: InventoryEntity;

  @ManyToOne(() => CustomerEntity, (customer) => customer.rentals)
  @JoinColumn({ name: 'customer_id' })
  customer: CustomerEntity;

  @ManyToOne(() => StaffEntity, (staff) => staff.rentals)
  @JoinColumn({ name: 'staff_id' })
  staff: StaffEntity;

  @OneToMany(() => PaymentEntity, (payment) => payment.rental)
  payments: PaymentEntity[];
}
