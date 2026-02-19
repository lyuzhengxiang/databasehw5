/**
 * Test 1: Init Command
 * Confirms database and tables are created successfully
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
import { initSourceConnection, closeConnections } from '../src/utils/database';

describe('Init Command', () => {
  let mysqlAvailable = false;

  beforeAll(async () => {
    mysqlAvailable = await isMySqlAvailable();
    cleanupTestDb();
  });

  afterAll(async () => {
    await closeConnections();
    cleanupTestDb();
  });

  test('should create SQLite database connection', async () => {
    if (!mysqlAvailable) {
      console.log('Skipping: MySQL not available');
      return;
    }

    // Create database connection
    const targetDb = new DataSource({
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

    // Check database is initialized
    expect(targetDb.isInitialized).toBe(true);

    await targetDb.destroy();
  });

  test('should create all required tables', async () => {
    if (!mysqlAvailable) {
      console.log('Skipping: MySQL not available');
      return;
    }

    const targetDb = new DataSource({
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

    // Query sqlite_master to get all tables
    const tables = await targetDb.query(
      "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    );

    const tableNames = tables.map((t: any) => t.name);

    // Verify all required tables exist
    expect(tableNames).toContain('dim_date');
    expect(tableNames).toContain('dim_film');
    expect(tableNames).toContain('dim_actor');
    expect(tableNames).toContain('dim_category');
    expect(tableNames).toContain('dim_store');
    expect(tableNames).toContain('dim_customer');
    expect(tableNames).toContain('bridge_film_actor');
    expect(tableNames).toContain('bridge_film_category');
    expect(tableNames).toContain('fact_rental');
    expect(tableNames).toContain('fact_payment');
    expect(tableNames).toContain('sync_state');

    await targetDb.destroy();
  });

  test('should verify MySQL connection', async () => {
    if (!mysqlAvailable) {
      console.log('Skipping: MySQL not available');
      return;
    }

    const sourceDb = await initSourceConnection();

    // Test query
    const result = await sourceDb.query('SELECT 1 as test');
    expect(Number(result[0].test)).toBe(1);

    await closeConnections();
  });

  test('should create sync_state table with correct schema', async () => {
    if (!mysqlAvailable) {
      console.log('Skipping: MySQL not available');
      return;
    }

    const targetDb = new DataSource({
      type: 'better-sqlite3',
      database: TEST_DB_PATH,
      entities: [SyncStateEntity],
      synchronize: true,
    });

    await targetDb.initialize();

    // Check sync_state table schema
    const columns = await targetDb.query(
      "PRAGMA table_info(sync_state)"
    );

    const columnNames = columns.map((c: any) => c.name);

    expect(columnNames).toContain('id');
    expect(columnNames).toContain('table_name');
    expect(columnNames).toContain('last_sync_time');

    await targetDb.destroy();
  });
});
