import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'dim_store' })
export class DimStoreEntity {
  @PrimaryGeneratedColumn({ type: 'integer' })
  store_key: number;

  @Column({ type: 'integer', unique: true })
  store_id: number;

  @Column({ type: 'varchar', length: 50 })
  city: string;

  @Column({ type: 'varchar', length: 50 })
  country: string;

  @Column({ type: 'datetime' })
  last_update: Date;
}
