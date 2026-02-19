/**
 * Test 3: Incremental Command (New Data)
 * Checks that new records added in Sakila appear correctly in SQLite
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
import { ActorEntity, FilmEntity } from '../src/models/source';
import { initSourceConnection, closeConnections } from '../src/utils/database';
import { SyncService } from '../src/services/sync.service';

// Helper to update sync state
async function updateSyncState(targetDb: DataSource, tableName: string, syncTime: Date) {
  const repo = targetDb.getRepository(SyncStateEntity);
  let state = await repo.findOne({ where: { table_name: tableName } });
  if (state) {
    state.last_sync_time = syncTime;
  } else {
    state = repo.create({ table_name: tableName, last_sync_time: syncTime });
  }
  await repo.save(state);
}

describe('Incremental Command (New Data)', () => {
  let mysqlAvailable = false;
  let sourceDb: DataSource;
  let targetDb: DataSource;

  const testActorId = 9999;
  const testFilmId = 9999;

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

    // Run initial full load
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.fullLoad();
  });

  afterAll(async () => {
    if (!mysqlAvailable) return;

    // Cleanup test data
    try {
      await sourceDb.getRepository(ActorEntity).delete({ actor_id: testActorId });
      await sourceDb.getRepository(FilmEntity).delete({ film_id: testFilmId });
    } catch {
      // Ignore cleanup errors
    }

    await closeConnections();
    if (targetDb && targetDb.isInitialized) {
      await targetDb.destroy();
    }
    cleanupTestDb();
  });

  test('should detect and sync new actor records', async () => {
    if (!mysqlAvailable) return;

    // Get initial count
    const initialCount = await targetDb.getRepository(DimActorEntity).count();

    // Add a new actor to Sakila
    const newActor = sourceDb.getRepository(ActorEntity).create({
      actor_id: testActorId,
      first_name: 'TEST',
      last_name: 'ACTOR',
      last_update: new Date()
    });
    await sourceDb.getRepository(ActorEntity).save(newActor);

    // Set sync state to before the new actor was added
    await updateSyncState(targetDb, 'actor', new Date(Date.now() - 60000));

    // Run incremental sync
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.incrementalSync();

    // Check the new actor was synced
    const newCount = await targetDb.getRepository(DimActorEntity).count();
    expect(newCount).toBe(initialCount + 1);

    const syncedActor = await targetDb.getRepository(DimActorEntity).findOne({
      where: { actor_id: testActorId }
    });
    expect(syncedActor).toBeDefined();
    expect(syncedActor?.first_name).toBe('TEST');
    expect(syncedActor?.last_name).toBe('ACTOR');
  });

  test('should detect and sync new film records', async () => {
    if (!mysqlAvailable) return;

    // Get initial count
    const initialCount = await targetDb.getRepository(DimFilmEntity).count();

    // Get a language_id for the new film
    const langResult = await sourceDb.query('SELECT language_id FROM language LIMIT 1');
    const languageId = langResult[0].language_id;

    // Add a new film to Sakila
    const newFilm = sourceDb.getRepository(FilmEntity).create({
      film_id: testFilmId,
      title: 'TEST FILM FOR SYNC',
      description: 'Test description',
      rating: 'PG',
      language_id: languageId,
      rental_duration: 3,
      rental_rate: 4.99,
      length: 120,
      replacement_cost: 19.99,
      release_year: 2024,
      last_update: new Date()
    });
    await sourceDb.getRepository(FilmEntity).save(newFilm);

    // Set sync state to before the new film was added
    await updateSyncState(targetDb, 'film', new Date(Date.now() - 60000));

    // Run incremental sync
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.incrementalSync();

    // Check the new film was synced
    const newCount = await targetDb.getRepository(DimFilmEntity).count();
    expect(newCount).toBe(initialCount + 1);

    const syncedFilm = await targetDb.getRepository(DimFilmEntity).findOne({
      where: { film_id: testFilmId }
    });
    expect(syncedFilm).toBeDefined();
    expect(syncedFilm?.title).toBe('TEST FILM FOR SYNC');
    expect(syncedFilm?.rating).toBe('PG');
  });

  test('should not duplicate existing records on re-sync', async () => {
    if (!mysqlAvailable) return;

    // Get current counts
    const actorCount = await targetDb.getRepository(DimActorEntity).count();
    const filmCount = await targetDb.getRepository(DimFilmEntity).count();

    // Run incremental sync again (with no new data)
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.incrementalSync();

    // Verify counts haven't changed (except for the test records we added)
    const newActorCount = await targetDb.getRepository(DimActorEntity).count();
    const newFilmCount = await targetDb.getRepository(DimFilmEntity).count();

    expect(newActorCount).toBe(actorCount);
    expect(newFilmCount).toBe(filmCount);
  });
});
