import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity({ name: 'sync_state' })
export class SyncStateEntity {
  @PrimaryGeneratedColumn({ type: 'integer' })
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  table_name: string;

  @Column({ type: 'datetime' })
  last_sync_time: Date;
}
