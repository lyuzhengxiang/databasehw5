import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'fact_rental' })
export class FactRentalEntity {
  @PrimaryGeneratedColumn({ type: 'integer' })
  fact_rental_key: number;

  @Column({ type: 'integer', unique: true })
  rental_id: number;

  @Column({ type: 'integer' })
  date_key_rented: number;

  @Column({ type: 'integer', nullable: true })
  date_key_returned: number | null;

  @Column({ type: 'integer' })
  film_key: number;

  @Column({ type: 'integer' })
  store_key: number;

  @Column({ type: 'integer' })
  customer_key: number;

  @Column({ type: 'integer' })
  staff_id: number;

  @Column({ type: 'integer' })
  rental_duration_days: number;
}
