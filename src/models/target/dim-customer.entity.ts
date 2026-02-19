import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'dim_customer' })
export class DimCustomerEntity {
  @PrimaryGeneratedColumn({ type: 'integer' })
  customer_key: number;

  @Column({ type: 'integer', unique: true })
  customer_id: number;

  @Column({ type: 'varchar', length: 45 })
  first_name: string;

  @Column({ type: 'varchar', length: 45 })
  last_name: string;

  @Column({ type: 'integer' })
  active: number;

  @Column({ type: 'varchar', length: 50 })
  city: string;

  @Column({ type: 'varchar', length: 50 })
  country: string;

  @Column({ type: 'datetime' })
  last_update: Date;
}
