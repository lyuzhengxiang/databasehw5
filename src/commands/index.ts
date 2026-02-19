import 'reflect-metadata';
import { Command } from 'commander';
import { DataSource } from 'typeorm';
import { initSourceConnection, initTargetConnection, closeConnections } from '../utils/database';
import { logger } from '../utils/logger';
import { SyncService } from '../services/sync.service';
import { ValidationService } from '../services/validation.service';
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
import fs from 'fs';
import path from 'path';

// SQLite database file
const getDbPath = (): string => {
  return process.env.SQLITE_DATABASE || path.join(__dirname, '../../analytics.db');
};

// Check if database exists
const databaseExists = (): boolean => {
  return fs.existsSync(getDbPath());
};

// Delete database file
const deleteDatabase = (): void => {
  const dbPath = getDbPath();
  if (fs.existsSync(dbPath)) {
    fs.unlinkSync(dbPath);
    logger.info(`Deleted existing database: ${dbPath}`);
  }
};

// Create indexes for better performance
const createIndexes = async (targetDb: any): Promise<void> => {
  logger.info('Creating indexes...');

  const indexQueries = [
    'CREATE INDEX IF NOT EXISTS idx_dim_film_film_id ON dim_film(film_id)',
    'CREATE INDEX IF NOT EXISTS idx_dim_actor_actor_id ON dim_actor(actor_id)',
    'CREATE INDEX IF NOT EXISTS idx_dim_category_category_id ON dim_category(category_id)',
    'CREATE INDEX IF NOT EXISTS idx_dim_store_store_id ON dim_store(store_id)',
    'CREATE INDEX IF NOT EXISTS idx_dim_customer_customer_id ON dim_customer(customer_id)',
    'CREATE INDEX IF NOT EXISTS idx_fact_rental_date_rented ON fact_rental(date_key_rented)',
    'CREATE INDEX IF NOT EXISTS idx_fact_rental_date_returned ON fact_rental(date_key_returned)',
    'CREATE INDEX IF NOT EXISTS idx_fact_rental_film_key ON fact_rental(film_key)',
    'CREATE INDEX IF NOT EXISTS idx_fact_rental_store_key ON fact_rental(store_key)',
    'CREATE INDEX IF NOT EXISTS idx_fact_rental_customer_key ON fact_rental(customer_key)',
    'CREATE INDEX IF NOT EXISTS idx_fact_payment_date_paid ON fact_payment(date_key_paid)',
    'CREATE INDEX IF NOT EXISTS idx_fact_payment_customer_key ON fact_payment(customer_key)',
    'CREATE INDEX IF NOT EXISTS idx_fact_payment_store_key ON fact_payment(store_key)',
  ];

  for (const query of indexQueries) {
    await targetDb.query(query);
  }

  logger.info('Indexes created successfully');
};

export const initCommand = async (options: { force?: boolean }): Promise<void> => {
  logger.info('Initializing analytics database...');

  try {
    // Delete existing database if force flag is set
    if (options.force && databaseExists()) {
      deleteDatabase();
    }

    // Check if database already exists
    if (databaseExists() && !options.force) {
      console.log('Database already exists. Use --force to recreate.');
      logger.info('Database already exists. Use --force to recreate.');
      return;
    }

    // Test MySQL connection
    console.log('Testing MySQL connection...');
    const sourceDb = await initSourceConnection();
    console.log('MySQL connection successful!');
    logger.info('MySQL connection successful');

    // Initialize SQLite connection
    console.log('Creating SQLite database...');
    const targetDb = await initTargetConnection();

    // Create a temporary datasource with synchronize enabled
    const tempDataSource = new DataSource({
      type: 'better-sqlite3',
      database: getDbPath(),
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
      logging: false,
    });

    await tempDataSource.initialize();
    await tempDataSource.destroy();

    // Create indexes
    await createIndexes(targetDb);

    // Close connections
    await closeConnections();

    console.log('\n========================================');
    console.log('  Database initialization successful!');
    console.log('========================================');
    console.log(`Database location: ${getDbPath()}`);
    console.log('\nCreated tables:');
    console.log('  - dim_date');
    console.log('  - dim_film');
    console.log('  - dim_actor');
    console.log('  - dim_category');
    console.log('  - dim_store');
    console.log('  - dim_customer');
    console.log('  - bridge_film_actor');
    console.log('  - bridge_film_category');
    console.log('  - fact_rental');
    console.log('  - fact_payment');
    console.log('  - sync_state');
    console.log('========================================\n');

    logger.info('Database initialization completed successfully');

  } catch (error) {
    console.error('Failed to initialize database:', error);
    logger.error('Failed to initialize database:', error);
    await closeConnections();
    process.exit(1);
  }
};

export const fullLoadCommand = async (): Promise<void> => {
  logger.info('Starting full data load...');

  try {
    // Check if database exists
    if (!databaseExists()) {
      console.error('Database not initialized. Run "init" command first.');
      logger.error('Database not initialized');
      process.exit(1);
    }

    // Initialize connections
    console.log('Connecting to databases...');
    const sourceDb = await initSourceConnection();
    const targetDb = await initTargetConnection();

    console.log('Starting full load from Sakila to SQLite...');
    console.log('This may take a few minutes...\n');

    // Create sync service and run full load
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.fullLoad();

    // Close connections
    await closeConnections();

    console.log('\n========================================');
    console.log('  Full load completed successfully!');
    console.log('========================================\n');

    logger.info('Full load completed successfully');

  } catch (error) {
    console.error('Full load failed:', error);
    logger.error('Full load failed:', error);
    await closeConnections();
    process.exit(1);
  }
};

export const incrementalCommand = async (): Promise<void> => {
  logger.info('Starting incremental sync...');

  try {
    // Check if database exists
    if (!databaseExists()) {
      console.error('Database not initialized. Run "init" command first.');
      logger.error('Database not initialized');
      process.exit(1);
    }

    // Initialize connections
    console.log('Connecting to databases...');
    const sourceDb = await initSourceConnection();
    const targetDb = await initTargetConnection();

    console.log('Starting incremental sync...\n');

    // Create sync service and run incremental sync
    const syncService = new SyncService(sourceDb, targetDb);
    await syncService.incrementalSync();

    // Close connections
    await closeConnections();

    console.log('\n========================================');
    console.log('  Incremental sync completed successfully!');
    console.log('========================================\n');

    logger.info('Incremental sync completed successfully');

  } catch (error) {
    console.error('Incremental sync failed:', error);
    logger.error('Incremental sync failed:', error);
    await closeConnections();
    process.exit(1);
  }
};

export const validateCommand = async (options: { days?: number }): Promise<void> => {
  logger.info('Starting data validation...');

  try {
    // Check if database exists
    if (!databaseExists()) {
      console.error('Database not initialized. Run "init" command first.');
      logger.error('Database not initialized');
      process.exit(1);
    }

    // Initialize connections
    console.log('Connecting to databases...');
    const sourceDb = await initSourceConnection();
    const targetDb = await initTargetConnection();

    const days = options.days || 30;
    console.log(`Validating data for the last ${days} days...\n`);

    // Create validation service and run validation
    const validationService = new ValidationService(sourceDb, targetDb);
    const result = await validationService.validate(days);

    // Print validation report
    validationService.printValidationReport(result);

    // Close connections
    await closeConnections();

    // Exit with error code if validation failed
    if (result.overallStatus === 'FAIL') {
      logger.error('Data validation failed');
      process.exit(1);
    }

    logger.info('Data validation completed');

  } catch (error) {
    console.error('Validation failed:', error);
    logger.error('Validation failed:', error);
    await closeConnections();
    process.exit(1);
  }
};

// Main CLI program
export const program = new Command();

program
  .name('sakila-sync')
  .description('ORM Data Sync Process: MySQL Sakila to SQLite Analytics')
  .version('1.0.0');

program
  .command('init')
  .description('Initialize the analytics database and create all tables')
  .option('-f, --force', 'Delete existing database and recreate', false)
  .action(async (options) => {
    await initCommand(options);
  });

program
  .command('full-load')
  .description('Perform a complete import from Sakila to SQLite')
  .action(async () => {
    await fullLoadCommand();
  });

program
  .command('incremental')
  .description('Perform an incremental sync based on timestamps')
  .action(async () => {
    await incrementalCommand();
  });

program
  .command('validate')
  .description('Verify data consistency between MySQL and SQLite')
  .option('-d, --days <days>', 'Number of days to validate (default: 30)', '30')
  .action(async (options) => {
    await validateCommand({ days: parseInt(options.days) });
  });
