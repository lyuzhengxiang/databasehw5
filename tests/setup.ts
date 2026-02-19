import 'reflect-metadata';
import * as dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load test environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Use in-memory database for tests to avoid file locking issues
export const TEST_DB_PATH = ':memory:';

// Cleanup test database (no-op for in-memory)
export const cleanupTestDb = (): void => {
  // No cleanup needed for in-memory database
};

// Check if MySQL is available
export const isMySqlAvailable = async (): Promise<boolean> => {
  try {
    const { initSourceConnection, closeConnections } = await import('../src/utils/database');
    await initSourceConnection();
    await closeConnections();
    return true;
  } catch {
    return false;
  }
};
