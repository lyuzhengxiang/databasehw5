import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'fact_payment' })
export class FactPaymentEntity {
  @PrimaryGeneratedColumn({ type: 'integer' })
  fact_payment_key: number;

  @Column({ type: 'integer', unique: true })
  payment_id: number;

  @Column({ type: 'integer' })
  date_key_paid: number;

  @Column({ type: 'integer' })
  customer_key: number;

  @Column({ type: 'integer' })
  store_key: number;

  @Column({ type: 'integer' })
  staff_id: number;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  amount: number;
}
