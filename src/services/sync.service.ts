import { DataSource, Repository, In } from 'typeorm';
import { logger } from '../utils/logger';
import {
  DimDateEntity,
  DimFilmEntity,
  DimActorEntity,
  DimCategoryEntity,
  DimStoreEntity,
  DimCustomerEntity,
  BridgeFilmActorEntity,
  BridgeFilmCategoryEntity,
  FactRentalEntity,
  FactPaymentEntity,
  SyncStateEntity
} from '../models/target';
import {
  ActorEntity,
  CategoryEntity,
  FilmEntity,
  FilmActorEntity,
  FilmCategoryEntity,
  LanguageEntity,
  InventoryEntity,
  RentalEntity,
  PaymentEntity,
  StoreEntity,
  CustomerEntity,
  CityEntity,
  CountryEntity
} from '../models/source';
import { generateDateKey, getQuarter, isWeekend, getDayOfWeek } from '../utils/date-helpers';

export class SyncService {
  private sourceDb: DataSource;
  private targetDb: DataSource;

  // Repositories
  private sourceActorRepo!: Repository<ActorEntity>;
  private sourceCategoryRepo!: Repository<CategoryEntity>;
  private sourceFilmRepo!: Repository<FilmEntity>;
  private sourceFilmActorRepo!: Repository<FilmActorEntity>;
  private sourceFilmCategoryRepo!: Repository<FilmCategoryEntity>;
  private sourceLanguageRepo!: Repository<LanguageEntity>;
  private sourceInventoryRepo!: Repository<InventoryEntity>;
  private sourceRentalRepo!: Repository<RentalEntity>;
  private sourcePaymentRepo!: Repository<PaymentEntity>;
  private sourceStoreRepo!: Repository<StoreEntity>;
  private sourceCustomerRepo!: Repository<CustomerEntity>;

  private targetDimDateRepo!: Repository<DimDateEntity>;
  private targetDimFilmRepo!: Repository<DimFilmEntity>;
  private targetDimActorRepo!: Repository<DimActorEntity>;
  private targetDimCategoryRepo!: Repository<DimCategoryEntity>;
  private targetDimStoreRepo!: Repository<DimStoreEntity>;
  private targetDimCustomerRepo!: Repository<DimCustomerEntity>;
  private targetBridgeFilmActorRepo!: Repository<BridgeFilmActorEntity>;
  private targetBridgeFilmCategoryRepo!: Repository<BridgeFilmCategoryEntity>;
  private targetFactRentalRepo!: Repository<FactRentalEntity>;
  private targetFactPaymentRepo!: Repository<FactPaymentEntity>;
  private targetSyncStateRepo!: Repository<SyncStateEntity>;

  // Key mappings (source_id -> target_key)
  private filmKeyMap: Map<number, number> = new Map();
  private actorKeyMap: Map<number, number> = new Map();
  private categoryKeyMap: Map<number, number> = new Map();
  private storeKeyMap: Map<number, number> = new Map();
  private customerKeyMap: Map<number, number> = new Map();

  constructor(sourceDb: DataSource, targetDb: DataSource) {
    this.sourceDb = sourceDb;
    this.targetDb = targetDb;
    this.initRepositories();
  }

  private initRepositories(): void {
    // Source repositories
    this.sourceActorRepo = this.sourceDb.getRepository(ActorEntity);
    this.sourceCategoryRepo = this.sourceDb.getRepository(CategoryEntity);
    this.sourceFilmRepo = this.sourceDb.getRepository(FilmEntity);
    this.sourceFilmActorRepo = this.sourceDb.getRepository(FilmActorEntity);
    this.sourceFilmCategoryRepo = this.sourceDb.getRepository(FilmCategoryEntity);
    this.sourceLanguageRepo = this.sourceDb.getRepository(LanguageEntity);
    this.sourceInventoryRepo = this.sourceDb.getRepository(InventoryEntity);
    this.sourceRentalRepo = this.sourceDb.getRepository(RentalEntity);
    this.sourcePaymentRepo = this.sourceDb.getRepository(PaymentEntity);
    this.sourceStoreRepo = this.sourceDb.getRepository(StoreEntity);
    this.sourceCustomerRepo = this.sourceDb.getRepository(CustomerEntity);

    // Target repositories
    this.targetDimDateRepo = this.targetDb.getRepository(DimDateEntity);
    this.targetDimFilmRepo = this.targetDb.getRepository(DimFilmEntity);
    this.targetDimActorRepo = this.targetDb.getRepository(DimActorEntity);
    this.targetDimCategoryRepo = this.targetDb.getRepository(DimCategoryEntity);
    this.targetDimStoreRepo = this.targetDb.getRepository(DimStoreEntity);
    this.targetDimCustomerRepo = this.targetDb.getRepository(DimCustomerEntity);
    this.targetBridgeFilmActorRepo = this.targetDb.getRepository(BridgeFilmActorEntity);
    this.targetBridgeFilmCategoryRepo = this.targetDb.getRepository(BridgeFilmCategoryEntity);
    this.targetFactRentalRepo = this.targetDb.getRepository(FactRentalEntity);
    this.targetFactPaymentRepo = this.targetDb.getRepository(FactPaymentEntity);
    this.targetSyncStateRepo = this.targetDb.getRepository(SyncStateEntity);
  }

  // Initialize key mappings from existing data
  async loadKeyMappings(): Promise<void> {
    logger.info('Loading key mappings from existing data...');

    const films = await this.targetDimFilmRepo.find();
    for (const film of films) {
      this.filmKeyMap.set(film.film_id, film.film_key);
    }

    const actors = await this.targetDimActorRepo.find();
    for (const actor of actors) {
      this.actorKeyMap.set(actor.actor_id, actor.actor_key);
    }

    const categories = await this.targetDimCategoryRepo.find();
    for (const cat of categories) {
      this.categoryKeyMap.set(cat.category_id, cat.category_key);
    }

    const stores = await this.targetDimStoreRepo.find();
    for (const store of stores) {
      this.storeKeyMap.set(store.store_id, store.store_key);
    }

    const customers = await this.targetDimCustomerRepo.find();
    for (const cust of customers) {
      this.customerKeyMap.set(cust.customer_id, cust.customer_key);
    }

    logger.info(`Key mappings loaded: films=${this.filmKeyMap.size}, actors=${this.actorKeyMap.size}, categories=${this.categoryKeyMap.size}, stores=${this.storeKeyMap.size}, customers=${this.customerKeyMap.size}`);
  }

  // Get last sync time for a table
  async getLastSyncTime(tableName: string): Promise<Date | null> {
    const state = await this.targetSyncStateRepo.findOne({
      where: { table_name: tableName }
    });
    return state ? state.last_sync_time : null;
  }

  // Update sync state for a table
  async updateSyncState(tableName: string, syncTime: Date): Promise<void> {
    let state = await this.targetSyncStateRepo.findOne({
      where: { table_name: tableName }
    });

    if (state) {
      state.last_sync_time = syncTime;
    } else {
      state = this.targetSyncStateRepo.create({
        table_name: tableName,
        last_sync_time: syncTime
      });
    }

    await this.targetSyncStateRepo.save(state);
    logger.info(`Updated sync state for ${tableName} to ${syncTime.toISOString()}`);
  }

  // Generate dim_date entries for a date range
  async generateDimDates(startDate: Date, endDate: Date): Promise<void> {
    logger.info(`Generating dim_date entries from ${startDate.toISOString()} to ${endDate.toISOString()}`);

    const dates: DimDateEntity[] = [];
    const current = new Date(startDate);

    while (current <= endDate) {
      const dateKey = generateDateKey(current);

      // Check if date already exists
      const existing = await this.targetDimDateRepo.findOne({
        where: { date_key: dateKey }
      });

      if (!existing) {
        const dimDate = this.targetDimDateRepo.create({
          date_key: dateKey,
          date: new Date(current),
          year: current.getFullYear(),
          quarter: getQuarter(current.getMonth() + 1),
          month: current.getMonth() + 1,
          day_of_month: current.getDate(),
          day_of_week: getDayOfWeek(current),
          is_weekend: isWeekend(current)
        });
        dates.push(dimDate);
      }

      current.setDate(current.getDate() + 1);
    }

    if (dates.length > 0) {
      await this.targetDimDateRepo.save(dates);
      logger.info(`Generated ${dates.length} new dim_date entries`);
    } else {
      logger.info('No new dim_date entries needed');
    }
  }

  // Sync dim_actor
  async syncDimActors(since?: Date): Promise<number> {
    logger.info(`Syncing dim_actor (since: ${since?.toISOString() || 'full load'})`);

    const query = this.sourceActorRepo.createQueryBuilder('actor');
    if (since) {
      query.where('actor.last_update > :since', { since });
    }

    const actors = await query.getMany();
    let count = 0;

    for (const actor of actors) {
      let dimActor = await this.targetDimActorRepo.findOne({
        where: { actor_id: actor.actor_id }
      });

      if (dimActor) {
        // Update existing
        dimActor.first_name = actor.first_name;
        dimActor.last_name = actor.last_name;
        dimActor.last_update = actor.last_update;
      } else {
        // Create new
        dimActor = this.targetDimActorRepo.create({
          actor_id: actor.actor_id,
          first_name: actor.first_name,
          last_name: actor.last_name,
          last_update: actor.last_update
        });
      }

      await this.targetDimActorRepo.save(dimActor);
      this.actorKeyMap.set(actor.actor_id, dimActor.actor_key);
      count++;
    }

    logger.info(`Synced ${count} actors`);
    return count;
  }

  // Sync dim_category
  async syncDimCategories(since?: Date): Promise<number> {
    logger.info(`Syncing dim_category (since: ${since?.toISOString() || 'full load'})`);

    const query = this.sourceCategoryRepo.createQueryBuilder('category');
    if (since) {
      query.where('category.last_update > :since', { since });
    }

    const categories = await query.getMany();
    let count = 0;

    for (const cat of categories) {
      let dimCat = await this.targetDimCategoryRepo.findOne({
        where: { category_id: cat.category_id }
      });

      if (dimCat) {
        dimCat.name = cat.name;
        dimCat.last_update = cat.last_update;
      } else {
        dimCat = this.targetDimCategoryRepo.create({
          category_id: cat.category_id,
          name: cat.name,
          last_update: cat.last_update
        });
      }

      await this.targetDimCategoryRepo.save(dimCat);
      this.categoryKeyMap.set(cat.category_id, dimCat.category_key);
      count++;
    }

    logger.info(`Synced ${count} categories`);
    return count;
  }

  // Sync dim_film
  async syncDimFilms(since?: Date): Promise<number> {
    logger.info(`Syncing dim_film (since: ${since?.toISOString() || 'full load'})`);

    const query = this.sourceFilmRepo.createQueryBuilder('film')
      .leftJoinAndSelect('film.language', 'language');

    if (since) {
      query.where('film.last_update > :since', { since });
    }

    const films = await query.getMany();
    let count = 0;

    for (const film of films) {
      let dimFilm = await this.targetDimFilmRepo.findOne({
        where: { film_id: film.film_id }
      });

      const filmData = {
        film_id: film.film_id,
        title: film.title,
        rating: film.rating,
        length: film.length,
        language: film.language?.name || 'Unknown',
        release_year: film.release_year,
        last_update: film.last_update
      };

      if (dimFilm) {
        Object.assign(dimFilm, filmData);
      } else {
        dimFilm = this.targetDimFilmRepo.create(filmData);
      }

      await this.targetDimFilmRepo.save(dimFilm);
      this.filmKeyMap.set(film.film_id, dimFilm.film_key);
      count++;
    }

    logger.info(`Synced ${count} films`);
    return count;
  }

  // Sync dim_store
  async syncDimStores(since?: Date): Promise<number> {
    logger.info(`Syncing dim_store (since: ${since?.toISOString() || 'full load'})`);

    const query = this.sourceStoreRepo.createQueryBuilder('store')
      .leftJoinAndSelect('store.address', 'address')
      .leftJoinAndSelect('address.city', 'city')
      .leftJoinAndSelect('city.country', 'country');

    if (since) {
      query.where('store.last_update > :since', { since });
    }

    const stores = await query.getMany();
    let count = 0;

    for (const store of stores) {
      let dimStore = await this.targetDimStoreRepo.findOne({
        where: { store_id: store.store_id }
      });

      const storeData = {
        store_id: store.store_id,
        city: store.address?.city?.city || 'Unknown',
        country: store.address?.city?.country?.country || 'Unknown',
        last_update: store.last_update
      };

      if (dimStore) {
        Object.assign(dimStore, storeData);
      } else {
        dimStore = this.targetDimStoreRepo.create(storeData);
      }

      await this.targetDimStoreRepo.save(dimStore);
      this.storeKeyMap.set(store.store_id, dimStore.store_key);
      count++;
    }

    logger.info(`Synced ${count} stores`);
    return count;
  }

  // Sync dim_customer
  async syncDimCustomers(since?: Date): Promise<number> {
    logger.info(`Syncing dim_customer (since: ${since?.toISOString() || 'full load'})`);

    const query = this.sourceCustomerRepo.createQueryBuilder('customer')
      .leftJoinAndSelect('customer.address', 'address')
      .leftJoinAndSelect('address.city', 'city')
      .leftJoinAndSelect('city.country', 'country');

    if (since) {
      query.where('customer.last_update > :since', { since });
    }

    const customers = await query.getMany();
    let count = 0;

    for (const cust of customers) {
      let dimCust = await this.targetDimCustomerRepo.findOne({
        where: { customer_id: cust.customer_id }
      });

      const custData = {
        customer_id: cust.customer_id,
        first_name: cust.first_name,
        last_name: cust.last_name,
        active: cust.active,
        city: cust.address?.city?.city || 'Unknown',
        country: cust.address?.city?.country?.country || 'Unknown',
        last_update: cust.last_update
      };

      if (dimCust) {
        Object.assign(dimCust, custData);
      } else {
        dimCust = this.targetDimCustomerRepo.create(custData);
      }

      await this.targetDimCustomerRepo.save(dimCust);
      this.customerKeyMap.set(cust.customer_id, dimCust.customer_key);
      count++;
    }

    logger.info(`Synced ${count} customers`);
    return count;
  }

  // Sync bridge_film_actor
  async syncBridgeFilmActor(since?: Date): Promise<number> {
    logger.info(`Syncing bridge_film_actor (since: ${since?.toISOString() || 'full load'})`);

    const query = this.sourceFilmActorRepo.createQueryBuilder('film_actor');
    if (since) {
      query.where('film_actor.last_update > :since', { since });
    }

    const filmActors = await query.getMany();
    let count = 0;

    for (const fa of filmActors) {
      const filmKey = this.filmKeyMap.get(fa.film_id);
      const actorKey = this.actorKeyMap.get(fa.actor_id);

      if (!filmKey || !actorKey) {
        logger.warn(`Skipping film_actor: film_id=${fa.film_id}, actor_id=${fa.actor_id} - keys not found`);
        continue;
      }

      const existing = await this.targetBridgeFilmActorRepo.findOne({
        where: { film_key: filmKey, actor_key: actorKey }
      });

      if (!existing) {
        const bridge = this.targetBridgeFilmActorRepo.create({
          film_key: filmKey,
          actor_key: actorKey
        });
        await this.targetBridgeFilmActorRepo.save(bridge);
        count++;
      }
    }

    logger.info(`Synced ${count} film-actor bridges`);
    return count;
  }

  // Sync bridge_film_category
  async syncBridgeFilmCategory(since?: Date): Promise<number> {
    logger.info(`Syncing bridge_film_category (since: ${since?.toISOString() || 'full load'})`);

    const query = this.sourceFilmCategoryRepo.createQueryBuilder('film_category');
    if (since) {
      query.where('film_category.last_update > :since', { since });
    }

    const filmCategories = await query.getMany();
    let count = 0;

    for (const fc of filmCategories) {
      const filmKey = this.filmKeyMap.get(fc.film_id);
      const categoryKey = this.categoryKeyMap.get(fc.category_id);

      if (!filmKey || !categoryKey) {
        logger.warn(`Skipping film_category: film_id=${fc.film_id}, category_id=${fc.category_id} - keys not found`);
        continue;
      }

      const existing = await this.targetBridgeFilmCategoryRepo.findOne({
        where: { film_key: filmKey, category_key: categoryKey }
      });

      if (!existing) {
        const bridge = this.targetBridgeFilmCategoryRepo.create({
          film_key: filmKey,
          category_key: categoryKey
        });
        await this.targetBridgeFilmCategoryRepo.save(bridge);
        count++;
      }
    }

    logger.info(`Synced ${count} film-category bridges`);
    return count;
  }

  // Sync fact_rental
  async syncFactRentals(since?: Date): Promise<number> {
    logger.info(`Syncing fact_rental (since: ${since?.toISOString() || 'full load'})`);

    const query = this.sourceRentalRepo.createQueryBuilder('rental')
      .leftJoinAndSelect('rental.inventory', 'inventory');

    if (since) {
      query.where('rental.last_update > :since', { since });
    }

    const rentals = await query.getMany();
    let count = 0;

    // Collect all dates to generate dim_date entries
    const dates = new Set<Date>();
    for (const rental of rentals) {
      dates.add(new Date(rental.rental_date));
      if (rental.return_date) {
        dates.add(new Date(rental.return_date));
      }
    }

    // Generate dim_date entries for these dates
    if (dates.size > 0) {
      const sortedDates = Array.from(dates).sort((a, b) => a.getTime() - b.getTime());
      await this.generateDimDates(sortedDates[0], sortedDates[sortedDates.length - 1]);
    }

    for (const rental of rentals) {
      let factRental = await this.targetFactRentalRepo.findOne({
        where: { rental_id: rental.rental_id }
      });

      const filmKey = this.filmKeyMap.get(rental.inventory?.film_id || 0);
      const storeKey = this.storeKeyMap.get(rental.inventory?.store_id || 0);
      const customerKey = this.customerKeyMap.get(rental.customer_id);

      if (!filmKey || !storeKey || !customerKey) {
        logger.warn(`Skipping rental ${rental.rental_id}: missing keys (film=${filmKey}, store=${storeKey}, customer=${customerKey})`);
        continue;
      }

      const dateKeyRented = generateDateKey(new Date(rental.rental_date));
      const dateKeyReturned = rental.return_date ? generateDateKey(new Date(rental.return_date)) : null;

      // Calculate rental duration
      let durationDays = 0;
      if (rental.return_date) {
        const diff = new Date(rental.return_date).getTime() - new Date(rental.rental_date).getTime();
        durationDays = Math.floor(diff / (1000 * 60 * 60 * 24));
      }

      const rentalData = {
        rental_id: rental.rental_id,
        date_key_rented: dateKeyRented,
        date_key_returned: dateKeyReturned,
        film_key: filmKey,
        store_key: storeKey,
        customer_key: customerKey,
        staff_id: rental.staff_id,
        rental_duration_days: durationDays
      };

      if (factRental) {
        Object.assign(factRental, rentalData);
      } else {
        factRental = this.targetFactRentalRepo.create(rentalData);
      }

      await this.targetFactRentalRepo.save(factRental);
      count++;
    }

    logger.info(`Synced ${count} rentals`);
    return count;
  }

  // Sync fact_payment
  async syncFactPayments(since?: Date): Promise<number> {
    logger.info(`Syncing fact_payment (since: ${since?.toISOString() || 'full load'})`);

    const query = this.sourcePaymentRepo.createQueryBuilder('payment')
      .leftJoinAndSelect('payment.staff', 'staff');

    if (since) {
      query.where('payment.last_update > :since', { since });
    }

    const payments = await query.getMany();
    let count = 0;

    // Collect all payment dates
    const dates = new Set<Date>();
    for (const payment of payments) {
      dates.add(new Date(payment.payment_date));
    }

    // Generate dim_date entries
    if (dates.size > 0) {
      const sortedDates = Array.from(dates).sort((a, b) => a.getTime() - b.getTime());
      await this.generateDimDates(sortedDates[0], sortedDates[sortedDates.length - 1]);
    }

    for (const payment of payments) {
      let factPayment = await this.targetFactPaymentRepo.findOne({
        where: { payment_id: payment.payment_id }
      });

      const customerKey = this.customerKeyMap.get(payment.customer_id);
      const storeKey = this.storeKeyMap.get(payment.staff?.store_id || 0);

      if (!customerKey || !storeKey) {
        logger.warn(`Skipping payment ${payment.payment_id}: missing keys (customer=${customerKey}, store=${storeKey})`);
        continue;
      }

      const dateKeyPaid = generateDateKey(new Date(payment.payment_date));

      const paymentData = {
        payment_id: payment.payment_id,
        date_key_paid: dateKeyPaid,
        customer_key: customerKey,
        store_key: storeKey,
        staff_id: payment.staff_id,
        amount: payment.amount
      };

      if (factPayment) {
        Object.assign(factPayment, paymentData);
      } else {
        factPayment = this.targetFactPaymentRepo.create(paymentData);
      }

      await this.targetFactPaymentRepo.save(factPayment);
      count++;
    }

    logger.info(`Synced ${count} payments`);
    return count;
  }

  // Full load
  async fullLoad(): Promise<void> {
    logger.info('Starting full load...');

    await this.loadKeyMappings();

    // Sync dimensions
    await this.syncDimActors();
    await this.syncDimCategories();
    await this.syncDimFilms();
    await this.syncDimStores();
    await this.syncDimCustomers();

    // Sync bridges
    await this.syncBridgeFilmActor();
    await this.syncBridgeFilmCategory();

    // Sync facts
    await this.syncFactRentals();
    await this.syncFactPayments();

    // Update sync states
    const now = new Date();
    await this.updateSyncState('actor', now);
    await this.updateSyncState('category', now);
    await this.updateSyncState('film', now);
    await this.updateSyncState('store', now);
    await this.updateSyncState('customer', now);
    await this.updateSyncState('film_actor', now);
    await this.updateSyncState('film_category', now);
    await this.updateSyncState('rental', now);
    await this.updateSyncState('payment', now);

    logger.info('Full load completed successfully');
  }

  // Incremental sync
  async incrementalSync(): Promise<void> {
    logger.info('Starting incremental sync...');

    await this.loadKeyMappings();

    // Get last sync times
    const actorSync = await this.getLastSyncTime('actor');
    const categorySync = await this.getLastSyncTime('category');
    const filmSync = await this.getLastSyncTime('film');
    const storeSync = await this.getLastSyncTime('store');
    const customerSync = await this.getLastSyncTime('customer');
    const filmActorSync = await this.getLastSyncTime('film_actor');
    const filmCategorySync = await this.getLastSyncTime('film_category');
    const rentalSync = await this.getLastSyncTime('rental');
    const paymentSync = await this.getLastSyncTime('payment');

    // Sync dimensions with their last sync times
    await this.syncDimActors(actorSync || undefined);
    await this.syncDimCategories(categorySync || undefined);
    await this.syncDimFilms(filmSync || undefined);
    await this.syncDimStores(storeSync || undefined);
    await this.syncDimCustomers(customerSync || undefined);

    // Sync bridges
    await this.syncBridgeFilmActor(filmActorSync || undefined);
    await this.syncBridgeFilmCategory(filmCategorySync || undefined);

    // Sync facts
    await this.syncFactRentals(rentalSync || undefined);
    await this.syncFactPayments(paymentSync || undefined);

    // Update sync states
    const now = new Date();
    await this.updateSyncState('actor', now);
    await this.updateSyncState('category', now);
    await this.updateSyncState('film', now);
    await this.updateSyncState('store', now);
    await this.updateSyncState('customer', now);
    await this.updateSyncState('film_actor', now);
    await this.updateSyncState('film_category', now);
    await this.updateSyncState('rental', now);
    await this.updateSyncState('payment', now);

    logger.info('Incremental sync completed successfully');
  }
}
