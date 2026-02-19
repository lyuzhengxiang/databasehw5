/**
 * Test 2: Full-load Command
 * Verifies all data from Sakila is loaded into SQLite
 */

import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { TEST_DB_PATH, cleanupTestDb, isMySqlAvailable } from './setup';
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
} from '../src/models/target';
import { initSourceConnection, initTargetConnection, closeConnections } from '../src/utils/database';
import { SyncService } from '../src/services/sync.service';

describe('Full-load Command', () => {
  let mysqlAvailable = false;
  let sourceDb: DataSource;
  let targetDb: DataSource;

  beforeAll(async () => {
    mysqlAvailable = await isMySqlAvailable();
    if (!mysqlAvailable) {
      console.log('Skipping all tests: MySQL not available');
      return;
    }

    cleanupTestDb();

    // Initialize connections
    sourceDb = await initSourceConnection();
    targetDb = new DataSource({
      type: 'better-sqlite3',
      database: TEST_DB_PATH,
      entities: [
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
      ],
      synchronize: true,
    });
    await targetDb.initialize();

    // Run full load
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.fullLoad();
  });

  afterAll(async () => {
    await closeConnections();
    if (targetDb && targetDb.isInitialized) {
      await targetDb.destroy();
    }
    cleanupTestDb();
  });

  test('should load all actors from Sakila', async () => {
    if (!mysqlAvailable) return;

    const actorCount = await targetDb.getRepository(DimActorEntity).count();
    expect(actorCount).toBeGreaterThan(0);
    expect(actorCount).toBe(200); // Sakila has 200 actors
  });

  test('should load all films from Sakila', async () => {
    if (!mysqlAvailable) return;

    const filmCount = await targetDb.getRepository(DimFilmEntity).count();
    expect(filmCount).toBeGreaterThan(0);
    expect(filmCount).toBe(1000); // Sakila has 1000 films
  });

  test('should load all categories from Sakila', async () => {
    if (!mysqlAvailable) return;

    const categoryCount = await targetDb.getRepository(DimCategoryEntity).count();
    expect(categoryCount).toBeGreaterThan(0);
    expect(categoryCount).toBe(16); // Sakila has 16 categories
  });

  test('should load all stores from Sakila', async () => {
    if (!mysqlAvailable) return;

    const storeCount = await targetDb.getRepository(DimStoreEntity).count();
    expect(storeCount).toBeGreaterThan(0);
    expect(storeCount).toBe(2); // Sakila has 2 stores
  });

  test('should load all customers from Sakila', async () => {
    if (!mysqlAvailable) return;

    const customerCount = await targetDb.getRepository(DimCustomerEntity).count();
    expect(customerCount).toBeGreaterThan(0);
    expect(customerCount).toBe(600); // Sakila has 600 customers
  });

  test('should load all rentals from Sakila', async () => {
    if (!mysqlAvailable) return;

    const rentalCount = await targetDb.getRepository(FactRentalEntity).count();
    expect(rentalCount).toBeGreaterThan(0);
    expect(rentalCount).toBe(16044); // Sakila has 16044 rentals
  });

  test('should load all payments from Sakila', async () => {
    if (!mysqlAvailable) return;

    const paymentCount = await targetDb.getRepository(FactPaymentEntity).count();
    expect(paymentCount).toBeGreaterThan(0);
    // Note: Sakila payment count can vary, typically around 16049
    expect(paymentCount).toBeGreaterThan(15000);
  });

  test('should create film-actor bridges', async () => {
    if (!mysqlAvailable) return;

    const bridgeCount = await targetDb.getRepository(BridgeFilmActorEntity).count();
    expect(bridgeCount).toBeGreaterThan(0);
    // Sakila has 5462 film-actor relationships
    expect(bridgeCount).toBe(5462);
  });

  test('should create film-category bridges', async () => {
    if (!mysqlAvailable) return;

    const bridgeCount = await targetDb.getRepository(BridgeFilmCategoryEntity).count();
    expect(bridgeCount).toBeGreaterThan(0);
    // Each film has one category, so 1000 bridges
    expect(bridgeCount).toBe(1000);
  });

  test('should update sync_state after full load', async () => {
    if (!mysqlAvailable) return;

    const syncStates = await targetDb.getRepository(SyncStateEntity).find();
    expect(syncStates.length).toBeGreaterThan(0);

    const tableNames = syncStates.map(s => s.table_name);
    expect(tableNames).toContain('actor');
    expect(tableNames).toContain('film');
    expect(tableNames).toContain('rental');
    expect(tableNames).toContain('payment');
  });
});
