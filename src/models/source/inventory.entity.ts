import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { FilmEntity } from './film.entity';
import { StoreEntity } from './store.entity';
import { RentalEntity } from './rental.entity';

@Entity({ name: 'inventory' })
export class InventoryEntity {
  @PrimaryColumn({ type: 'int' })
  inventory_id: number;

  @Column({ type: 'int' })
  film_id: number;

  @Column({ type: 'int' })
  store_id: number;

  @Column({ type: 'timestamp' })
  last_update: Date;

  @ManyToOne(() => FilmEntity, (film) => film.inventory)
  @JoinColumn({ name: 'film_id' })
  film: FilmEntity;

  @ManyToOne(() => StoreEntity, (store) => store.inventory)
  @JoinColumn({ name: 'store_id' })
  store: StoreEntity;

  @OneToMany(() => RentalEntity, (rental) => rental.inventory)
  rentals: RentalEntity[];
}
