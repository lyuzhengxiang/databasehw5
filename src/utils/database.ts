import 'reflect-metadata';
import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config();

// Source entities (MySQL Sakila)
const sourceEntities = [
  path.join(__dirname, '../models/source/*.entity.{js,ts}')
];

// Target entities (SQLite Analytics)
const targetEntities = [
  path.join(__dirname, '../models/target/*.entity.{js,ts}')
];

// MySQL Source DataSource (Sakila)
export const getSourceDataSource = (): DataSource => {
  return new DataSource({
    type: 'mysql',
    host: process.env.MYSQL_HOST || 'localhost',
    port: parseInt(process.env.MYSQL_PORT || '3306'),
    username: process.env.MYSQL_USERNAME || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'sakila',
    entities: sourceEntities,
    synchronize: false,
    logging: false,
    timezone: 'Z',
  } as DataSourceOptions);
};

// SQLite Target DataSource (Analytics)
export const getTargetDataSource = (database?: string): DataSource => {
  const dbPath = database || process.env.SQLITE_DATABASE || path.join(__dirname, '../../analytics.db');

  return new DataSource({
    type: 'better-sqlite3',
    database: dbPath,
    entities: targetEntities,
    synchronize: false,
    logging: false,
  } as DataSourceOptions);
};

// Singleton instances
let sourceDataSource: DataSource | null = null;
let targetDataSource: DataSource | null = null;

export const initSourceConnection = async (): Promise<DataSource> => {
  if (!sourceDataSource || !sourceDataSource.isInitialized) {
    sourceDataSource = getSourceDataSource();
    await sourceDataSource.initialize();
  }
  return sourceDataSource;
};

export const initTargetConnection = async (database?: string): Promise<DataSource> => {
  if (!targetDataSource || !targetDataSource.isInitialized) {
    targetDataSource = getTargetDataSource(database);
    await targetDataSource.initialize();
  }
  return targetDataSource;
};

export const closeConnections = async (): Promise<void> => {
  if (sourceDataSource && sourceDataSource.isInitialized) {
    await sourceDataSource.destroy();
    sourceDataSource = null;
  }
  if (targetDataSource && targetDataSource.isInitialized) {
    await targetDataSource.destroy();
    targetDataSource = null;
  }
};

export const getSourceDataSourceInstance = (): DataSource | null => sourceDataSource;
export const getTargetDataSourceInstance = (): DataSource | null => targetDataSource;
