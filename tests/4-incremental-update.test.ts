/**
 * Test 4: Incremental Command (Updates)
 * Ensures existing rows are updated when source data changes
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
import { ActorEntity, CategoryEntity } from '../src/models/source';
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

describe('Incremental Command (Updates)', () => {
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

    // Run initial full load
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

  test('should update existing actor when source data changes', async () => {
    if (!mysqlAvailable) return;

    // Get an existing actor
    const sourceActor = await sourceDb.getRepository(ActorEntity).findOne({
      where: { actor_id: 1 }
    });
    expect(sourceActor).toBeDefined();

    const originalFirstName = sourceActor!.first_name;
    const originalLastName = sourceActor!.last_name;

    // Modify the actor in source
    sourceActor!.first_name = 'UPDATED_FIRST';
    sourceActor!.last_name = 'UPDATED_LAST';
    sourceActor!.last_update = new Date();
    await sourceDb.getRepository(ActorEntity).save(sourceActor!);

    // Set sync state to trigger update
    await updateSyncState(targetDb, 'actor', new Date(Date.now() - 60000));

    // Run incremental sync
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.incrementalSync();

    // Verify the actor was updated in target
    const targetActor = await targetDb.getRepository(DimActorEntity).findOne({
      where: { actor_id: 1 }
    });
    expect(targetActor).toBeDefined();
    expect(targetActor!.first_name).toBe('UPDATED_FIRST');
    expect(targetActor!.last_name).toBe('UPDATED_LAST');

    // Restore original data
    sourceActor!.first_name = originalFirstName;
    sourceActor!.last_name = originalLastName;
    sourceActor!.last_update = new Date();
    await sourceDb.getRepository(ActorEntity).save(sourceActor!);
  });

  test('should update existing category when source data changes', async () => {
    if (!mysqlAvailable) return;

    // Get an existing category (no triggers like customer table)
    const sourceCategory = await sourceDb.getRepository(CategoryEntity).findOne({
      where: { category_id: 1 }
    });
    expect(sourceCategory).toBeDefined();

    const originalName = sourceCategory!.name;

    // Modify the category in source
    sourceCategory!.name = 'UPDATED_CATEGORY';
    sourceCategory!.last_update = new Date();
    await sourceDb.getRepository(CategoryEntity).save(sourceCategory!);

    // Set sync state to trigger update
    await updateSyncState(targetDb, 'category', new Date(Date.now() - 60000));

    // Run incremental sync
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.incrementalSync();

    // Verify the category was updated in target
    const targetCategory = await targetDb.getRepository(DimCategoryEntity).findOne({
      where: { category_id: 1 }
    });
    expect(targetCategory).toBeDefined();
    expect(targetCategory!.name).toBe('UPDATED_CATEGORY');

    // Restore original data
    sourceCategory!.name = originalName;
    sourceCategory!.last_update = new Date();
    await sourceDb.getRepository(CategoryEntity).save(sourceCategory!);
  });

  test('should not update records that have not changed', async () => {
    if (!mysqlAvailable) return;

    // Get a target actor's current update time
    const targetActor = await targetDb.getRepository(DimActorEntity).findOne({
      where: { actor_id: 2 }
    });
    expect(targetActor).toBeDefined();

    const originalLastUpdate = targetActor!.last_update;

    // Set sync state to very recent (no changes expected)
    await updateSyncState(targetDb, 'actor', new Date());

    // Run incremental sync
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.incrementalSync();

    // Verify the actor's last_update hasn't changed
    const updatedActor = await targetDb.getRepository(DimActorEntity).findOne({
      where: { actor_id: 2 }
    });

    // The last_update should remain the same since no source change occurred
    // (assuming the source actor wasn't modified)
    expect(updatedActor!.last_update.getTime()).toBe(originalLastUpdate.getTime());
  });

  test('should preserve surrogate keys on update', async () => {
    if (!mysqlAvailable) return;

    // Get a target actor with their surrogate key
    const targetActor = await targetDb.getRepository(DimActorEntity).findOne({
      where: { actor_id: 3 }
    });
    expect(targetActor).toBeDefined();

    const originalKey = targetActor!.actor_key;

    // Modify the source actor
    const sourceActor = await sourceDb.getRepository(ActorEntity).findOne({
      where: { actor_id: 3 }
    });
    sourceActor!.first_name = 'KEY_TEST';
    sourceActor!.last_update = new Date();
    await sourceDb.getRepository(ActorEntity).save(sourceActor!);

    // Set sync state to trigger update
    await updateSyncState(targetDb, 'actor', new Date(Date.now() - 60000));

    // Run incremental sync
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.incrementalSync();

    // Verify surrogate key is preserved
    const updatedActor = await targetDb.getRepository(DimActorEntity).findOne({
      where: { actor_id: 3 }
    });
    expect(updatedActor!.actor_key).toBe(originalKey);

    // Restore original data
    sourceActor!.first_name = targetActor!.first_name;
    sourceActor!.last_update = new Date();
    await sourceDb.getRepository(ActorEntity).save(sourceActor!);
  });
});
