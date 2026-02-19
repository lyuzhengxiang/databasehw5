import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { AddressEntity } from './address.entity';
import { StaffEntity } from './staff.entity';
import { InventoryEntity } from './inventory.entity';
import { CustomerEntity } from './customer.entity';
import { PaymentEntity } from './payment.entity';

@Entity({ name: 'store' })
export class StoreEntity {
  @PrimaryColumn({ type: 'int' })
  store_id: number;

  @Column({ type: 'int' })
  manager_staff_id: number;

  @Column({ type: 'int' })
  address_id: number;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => AddressEntity, (address) => address.stores)
  @JoinColumn({ name: 'address_id' })
  address: AddressEntity;

  @ManyToOne(() => StaffEntity)
  @JoinColumn({ name: 'manager_staff_id' })
  manager: StaffEntity;

  @OneToMany(() => StaffEntity, (staff) => staff.store)
  staff: StaffEntity[];

  @OneToMany(() => InventoryEntity, (inventory) => inventory.store)
  inventory: InventoryEntity[];

  @OneToMany(() => CustomerEntity, (customer) => customer.store)
  customers: CustomerEntity[];

  @OneToMany(() => PaymentEntity, (payment) => payment.store)
  payments: PaymentEntity[];
}
