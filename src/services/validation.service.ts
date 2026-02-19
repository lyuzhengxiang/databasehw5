import { DataSource } from 'typeorm';
import { logger } from '../utils/logger';
import {
  DimFilmEntity,
  DimActorEntity,
  DimCategoryEntity,
  DimStoreEntity,
  DimCustomerEntity,
  FactRentalEntity,
  FactPaymentEntity
} from '../models/target';
import {
  FilmEntity,
  ActorEntity,
  CategoryEntity,
  StoreEntity,
  CustomerEntity,
  RentalEntity,
  PaymentEntity
} from '../models/source';

export interface ValidationResult {
  table: string;
  sourceCount: number;
  targetCount: number;
  difference: number;
  status: 'PASS' | 'WARNING' | 'FAIL';
  details?: string;
}

export interface PaymentValidation {
  store_id: number;
  sourceTotal: number;
  targetTotal: number;
  difference: number;
}

export class ValidationService {
  private sourceDb: DataSource;
  private targetDb: DataSource;

  constructor(sourceDb: DataSource, targetDb: DataSource) {
    this.sourceDb = sourceDb;
    this.targetDb = targetDb;
  }

  async validateCounts(days?: number): Promise<ValidationResult[]> {
    const results: ValidationResult[] = [];
    const cutoffDate = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;

    logger.info(`Validating counts (last ${days || 'all'} days)`);

    // Validate actor counts
    const sourceActorCount = await this.sourceDb.getRepository(ActorEntity).count();
    const targetActorCount = await this.targetDb.getRepository(DimActorEntity).count();
    results.push({
      table: 'actor',
      sourceCount: sourceActorCount,
      targetCount: targetActorCount,
      difference: targetActorCount - sourceActorCount,
      status: sourceActorCount === targetActorCount ? 'PASS' : 'FAIL'
    });

    // Validate category counts
    const sourceCategoryCount = await this.sourceDb.getRepository(CategoryEntity).count();
    const targetCategoryCount = await this.targetDb.getRepository(DimCategoryEntity).count();
    results.push({
      table: 'category',
      sourceCount: sourceCategoryCount,
      targetCount: targetCategoryCount,
      difference: targetCategoryCount - sourceCategoryCount,
      status: sourceCategoryCount === targetCategoryCount ? 'PASS' : 'FAIL'
    });

    // Validate film counts
    const sourceFilmCount = await this.sourceDb.getRepository(FilmEntity).count();
    const targetFilmCount = await this.targetDb.getRepository(DimFilmEntity).count();
    results.push({
      table: 'film',
      sourceCount: sourceFilmCount,
      targetCount: targetFilmCount,
      difference: targetFilmCount - sourceFilmCount,
      status: sourceFilmCount === targetFilmCount ? 'PASS' : 'FAIL'
    });

    // Validate store counts
    const sourceStoreCount = await this.sourceDb.getRepository(StoreEntity).count();
    const targetStoreCount = await this.targetDb.getRepository(DimStoreEntity).count();
    results.push({
      table: 'store',
      sourceCount: sourceStoreCount,
      targetCount: targetStoreCount,
      difference: targetStoreCount - sourceStoreCount,
      status: sourceStoreCount === targetStoreCount ? 'PASS' : 'FAIL'
    });

    // Validate customer counts
    const sourceCustomerCount = await this.sourceDb.getRepository(CustomerEntity).count();
    const targetCustomerCount = await this.targetDb.getRepository(DimCustomerEntity).count();
    results.push({
      table: 'customer',
      sourceCount: sourceCustomerCount,
      targetCount: targetCustomerCount,
      difference: targetCustomerCount - sourceCustomerCount,
      status: sourceCustomerCount === targetCustomerCount ? 'PASS' : 'FAIL'
    });

    // Validate rental counts
    const sourceRentalRepo = this.sourceDb.getRepository(RentalEntity);
    const targetRentalRepo = this.targetDb.getRepository(FactRentalEntity);

    let sourceRentalCount: number;
    let targetRentalCount: number;

    if (cutoffDate) {
      sourceRentalCount = await sourceRentalRepo
        .createQueryBuilder('rental')
        .where('rental.rental_date >= :cutoff', { cutoff: cutoffDate })
        .getCount();
      targetRentalCount = await targetRentalRepo
        .createQueryBuilder('fact_rental')
        .where('fact_rental.date_key_rented >= :cutoff', { cutoff: parseInt(cutoffDate.toISOString().slice(0, 10).replace(/-/g, '')) })
        .getCount();
    } else {
      sourceRentalCount = await sourceRentalRepo.count();
      targetRentalCount = await targetRentalRepo.count();
    }

    results.push({
      table: 'rental',
      sourceCount: sourceRentalCount,
      targetCount: targetRentalCount,
      difference: targetRentalCount - sourceRentalCount,
      status: sourceRentalCount === targetRentalCount ? 'PASS' : 'WARNING',
      details: cutoffDate ? `Filtered by date >= ${cutoffDate.toISOString()}` : undefined
    });

    // Validate payment counts
    const sourcePaymentRepo = this.sourceDb.getRepository(PaymentEntity);
    const targetPaymentRepo = this.targetDb.getRepository(FactPaymentEntity);

    let sourcePaymentCount: number;
    let targetPaymentCount: number;

    if (cutoffDate) {
      sourcePaymentCount = await sourcePaymentRepo
        .createQueryBuilder('payment')
        .where('payment.payment_date >= :cutoff', { cutoff: cutoffDate })
        .getCount();
      targetPaymentCount = await targetPaymentRepo
        .createQueryBuilder('fact_payment')
        .where('fact_payment.date_key_paid >= :cutoff', { cutoff: parseInt(cutoffDate.toISOString().slice(0, 10).replace(/-/g, '')) })
        .getCount();
    } else {
      sourcePaymentCount = await sourcePaymentRepo.count();
      targetPaymentCount = await targetPaymentRepo.count();
    }

    results.push({
      table: 'payment',
      sourceCount: sourcePaymentCount,
      targetCount: targetPaymentCount,
      difference: targetPaymentCount - sourcePaymentCount,
      status: sourcePaymentCount === targetPaymentCount ? 'PASS' : 'WARNING',
      details: cutoffDate ? `Filtered by date >= ${cutoffDate.toISOString()}` : undefined
    });

    return results;
  }

  async validatePaymentTotals(days?: number): Promise<PaymentValidation[]> {
    const cutoffDate = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : null;
    const results: PaymentValidation[] = [];

    logger.info(`Validating payment totals (last ${days || 'all'} days)`);

    // Get payment totals by store from source
    const sourcePaymentRepo = this.sourceDb.getRepository(PaymentEntity);
    let sourceQuery = sourcePaymentRepo
      .createQueryBuilder('payment')
      .leftJoin('payment.staff', 'staff')
      .select('staff.store_id', 'store_id')
      .addSelect('SUM(payment.amount)', 'total');

    if (cutoffDate) {
      sourceQuery = sourceQuery.where('payment.payment_date >= :cutoff', { cutoff: cutoffDate });
    }

    sourceQuery = sourceQuery.groupBy('staff.store_id');

    const sourceTotals = await sourceQuery.getRawMany();

    // Get payment totals by store from target
    const targetPaymentRepo = this.targetDb.getRepository(FactPaymentEntity);
    let targetQuery = targetPaymentRepo
      .createQueryBuilder('fact_payment')
      .select('fact_payment.store_key', 'store_key')
      .addSelect('SUM(fact_payment.amount)', 'total');

    if (cutoffDate) {
      targetQuery = targetQuery.where('fact_payment.date_key_paid >= :cutoff', { cutoff: parseInt(cutoffDate.toISOString().slice(0, 10).replace(/-/g, '')) });
    }

    targetQuery = targetQuery.groupBy('fact_payment.store_key');

    const targetTotals = await targetQuery.getRawMany();

    // Map store_key to store_id for comparison
    const storeRepo = this.targetDb.getRepository(DimStoreEntity);
    const stores = await storeRepo.find();
    const storeKeyToId = new Map(stores.map(s => [s.store_key, s.store_id]));

    // Compare totals
    const sourceMap = new Map(sourceTotals.map((t: any) => [t.store_id, parseFloat(t.total) || 0]));
    const targetMap = new Map(targetTotals.map((t: any) => [storeKeyToId.get(t.store_key), parseFloat(t.total) || 0]));

    const allStoreIds = new Set([...sourceMap.keys(), ...targetMap.keys()]);

    for (const storeId of allStoreIds) {
      const sourceTotal = sourceMap.get(storeId) || 0;
      const targetTotal = targetMap.get(storeId) || 0;

      results.push({
        store_id: storeId,
        sourceTotal: sourceTotal,
        targetTotal: targetTotal,
        difference: Math.abs(targetTotal - sourceTotal)
      });
    }

    return results;
  }

  async validate(days: number = 30): Promise<{
    counts: ValidationResult[];
    paymentTotals: PaymentValidation[];
    overallStatus: 'PASS' | 'WARNING' | 'FAIL';
  }> {
    logger.info('Starting validation...');

    const counts = await this.validateCounts(days);
    const paymentTotals = await this.validatePaymentTotals(days);

    // Determine overall status
    let overallStatus: 'PASS' | 'WARNING' | 'FAIL' = 'PASS';

    for (const result of counts) {
      if (result.status === 'FAIL') {
        overallStatus = 'FAIL';
        break;
      }
      if (result.status === 'WARNING') {
        overallStatus = 'WARNING';
      }
    }

    // Check for significant payment total differences
    for (const pt of paymentTotals) {
      if (pt.difference > 0.01) { // Allow for small floating point differences
        overallStatus = overallStatus === 'FAIL' ? 'FAIL' : 'WARNING';
      }
    }

    logger.info(`Validation completed with status: ${overallStatus}`);

    return {
      counts,
      paymentTotals,
      overallStatus
    };
  }

  printValidationReport(result: {
    counts: ValidationResult[];
    paymentTotals: PaymentValidation[];
    overallStatus: 'PASS' | 'WARNING' | 'FAIL';
  }): void {
    console.log('\n========================================');
    console.log('       DATA VALIDATION REPORT');
    console.log('========================================\n');

    console.log('RECORD COUNT VALIDATION');
    console.log('----------------------------------------');
    console.log(`${'Table'.padEnd(15)} ${'Source'.padEnd(10)} ${'Target'.padEnd(10)} ${'Diff'.padEnd(8)} Status`);
    console.log('----------------------------------------');

    for (const count of result.counts) {
      console.log(
        `${count.table.padEnd(15)} ${String(count.sourceCount).padEnd(10)} ${String(count.targetCount).padEnd(10)} ${String(count.difference).padEnd(8)} ${count.status}`
      );
      if (count.details) {
        console.log(`  Details: ${count.details}`);
      }
    }

    console.log('\n----------------------------------------');
    console.log('PAYMENT TOTALS BY STORE');
    console.log('----------------------------------------');
    console.log(`${'Store ID'.padEnd(10)} ${'Source Total'.padEnd(15)} ${'Target Total'.padEnd(15)} ${'Difference'.padEnd(12)}`);
    console.log('----------------------------------------');

    for (const pt of result.paymentTotals) {
      console.log(
        `${String(pt.store_id).padEnd(10)} $${pt.sourceTotal.toFixed(2).padEnd(14)} $${pt.targetTotal.toFixed(2).padEnd(14)} $${pt.difference.toFixed(2).padEnd(11)}`
      );
    }

    console.log('\n----------------------------------------');
    console.log(`OVERALL STATUS: ${result.overallStatus}`);
    console.log('========================================\n');
  }
}
