import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity({ name: 'dim_date' })
export class DimDateEntity {
  @PrimaryColumn({ type: 'integer' })
  date_key: number;

  @Column({ type: 'date' })
  date: Date;

  @Column({ type: 'integer' })
  year: number;

  @Column({ type: 'integer' })
  quarter: number;

  @Column({ type: 'integer' })
  month: number;

  @Column({ type: 'integer' })
  day_of_month: number;

  @Column({ type: 'integer' })
  day_of_week: number;

  @Column({ type: 'integer' })
  is_weekend: number;
}
