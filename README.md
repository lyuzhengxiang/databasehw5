# Sakila Data Sync: MySQL to SQLite Analytics

ORM-based data synchronization process that reads from MySQL Sakila database and loads data into a SQLite analytics database.

## Overview

This project implements a complete ETL (Extract, Transform, Load) pipeline using TypeORM:

- **Source**: MySQL Sakila database (operational)
- **Target**: SQLite analytics database (star schema)
- **ORM**: TypeORM (no raw SQL for reads/writes)

## Features

- Full data load from MySQL to SQLite
- Incremental sync using timestamps
- Data validation and consistency checks
- CLI interface with four commands
- Comprehensive test suite

## Prerequisites

- Node.js 18+
- MySQL 8.0+ with Sakila database loaded
- npm or yarn

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Load Sakila Database

Download and load the Sakila sample database into MySQL:

```bash
# Download Sakila database
wget https://downloads.mysql.com/docs/sakila-db.tar.gz
tar -xzf sakila-db.tar.gz

# Load into MySQL
mysql -u root -p < sakila-db/sakila-schema.sql
mysql -u root -p < sakila-db/sakila-data.sql
```

### 3. Configure Environment

Copy the example environment file and configure your MySQL connection:

```bash
cp .env.example .env
```

Edit `.env` with your MySQL credentials:

```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USERNAME=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=sakila

SQLITE_DATABASE=./analytics.db
```

## CLI Commands

### Init - Initialize the Analytics Database

Creates the SQLite database and all analytics tables:

```bash
npm run init
# or
npx ts-node src/index.ts init
```

Options:
- `-f, --force`: Delete existing database and recreate

### Full-Load - Complete Data Import

Loads all data from Sakila into SQLite:

```bash
npm run full-load
# or
npx ts-node src/index.ts full-load
```

### Incremental - Sync Changed Data

Syncs only new or modified records based on timestamps:

```bash
npm run incremental
# or
npx ts-node src/index.ts incremental
```

### Validate - Data Consistency Check

Compares record counts and totals between source and target:

```bash
npm run validate
# or
npx ts-node src/index.ts validate
```

Options:
- `-d, --days <days>`: Number of days to validate (default: 30)

## Target Schema (Analytics)

### Dimensions

| Table | Description |
|-------|-------------|
| `dim_date` | Calendar and derived date attributes |
| `dim_film` | Film details (title, rating, length, etc.) |
| `dim_actor` | Actor information |
| `dim_category` | Film categories/genres |
| `dim_store` | Store location details |
| `dim_customer` | Customer attributes |

### Bridges (Many-to-Many)

| Table | Description |
|-------|-------------|
| `bridge_film_actor` | Links films to actors |
| `bridge_film_category` | Links films to categories |

### Facts

| Table | Description |
|-------|-------------|
| `fact_rental` | Rental events with duration and relationships |
| `fact_payment` | Payment transactions for revenue analysis |

### System Tables

| Table | Description |
|-------|-------------|
| `sync_state` | Tracks last sync time for each table |

## Key Design Decisions

### Surrogate Keys

- All dimension tables use surrogate keys (`*_key`) for internal references
- Natural keys (`*_id`) preserve the original Sakila identifiers
- Example: `film_id=258` maps to `film_key=25801`

### Date Keys

- Dates are stored as integers in YYYYMMDD format
- Example: February 14, 2006 → `20060214`

### Incremental Sync

- Uses `last_update` timestamps from Sakila tables
- Tracks sync state in `sync_state` table
- Supports both inserts and updates

## Running Tests

```bash
# Run all tests
npm test

# Run specific test file
npx jest tests/1-init.test.ts
```

### Test Suite

1. **Init Command** - Database and table creation
2. **Full-load Command** - Complete data import verification
3. **Incremental (New Data)** - New record detection
4. **Incremental (Updates)** - Existing record updates
5. **Validate Command** - Data consistency checks

## Project Structure

```
.
├── src/
│   ├── commands/           # CLI command implementations
│   ├── models/
│   │   ├── source/         # MySQL Sakila entities
│   │   └── target/         # SQLite analytics entities
│   ├── services/
│   │   ├── sync.service.ts # Data synchronization logic
│   │   └── validation.service.ts
│   ├── utils/
│   │   ├── database.ts     # Database connections
│   │   ├── date-helpers.ts # Date utility functions
│   │   └── logger.ts       # Logging configuration
│   └── index.ts            # CLI entry point
├── tests/                  # Test files
├── .env                    # Environment configuration
├── package.json
└── tsconfig.json
```

## Schema Diagram

```
┌─────────────────┐       ┌─────────────────┐
│    dim_date     │       │    dim_film     │
├─────────────────┤       ├─────────────────┤
│ date_key (PK)   │       │ film_key (PK)   │
│ date            │       │ film_id         │
│ year            │       │ title           │
│ quarter         │       │ rating          │
│ month           │       │ length          │
│ day_of_month    │       │ language        │
│ day_of_week     │       │ release_year    │
│ is_weekend      │       │ last_update     │
└─────────────────┘       └────────┬────────┘
                                   │
┌─────────────────┐                │
│   dim_actor     │                │
├─────────────────┤       ┌────────┴────────┐
│ actor_key (PK)  │       │bridge_film_actor│
│ actor_id        │       ├─────────────────┤
│ first_name      │◄──────│ film_key (FK)   │
│ last_name       │       │ actor_key (FK)  │
│ last_update     │       └─────────────────┘
└─────────────────┘
                                   │
┌─────────────────┐       ┌────────┴────────┐
│  dim_category   │       │bridge_film_cat  │
├─────────────────┤       ├─────────────────┤
│ category_key(PK)│       │ film_key (FK)   │
│ category_id     │◄──────│ category_key(FK)│
│ name            │       └─────────────────┘
│ last_update     │
└─────────────────┘

┌─────────────────┐       ┌─────────────────┐
│   dim_store     │       │  dim_customer   │
├─────────────────┤       ├─────────────────┤
│ store_key (PK)  │       │customer_key(PK) │
│ store_id        │       │ customer_id     │
│ city            │       │ first_name      │
│ country         │       │ last_name       │
│ last_update     │       │ city            │
└────────┬────────┘       │ country         │
         │                │ last_update     │
         │                └────────┬────────┘
         │                         │
         │    ┌────────────────────┴───────────────────┐
         │    │                                        │
         ▼    ▼                                        ▼
┌────────────────────────┐          ┌────────────────────────┐
│     fact_rental        │          │    fact_payment        │
├────────────────────────┤          ├────────────────────────┤
│ fact_rental_key (PK)   │          │ fact_payment_key (PK)  │
│ rental_id              │          │ payment_id             │
│ date_key_rented (FK)   │          │ date_key_paid (FK)     │
│ date_key_returned (FK) │          │ customer_key (FK)      │
│ film_key (FK)          │          │ store_key (FK)         │
│ store_key (FK)         │          │ staff_id               │
│ customer_key (FK)      │          │ amount                 │
│ staff_id               │          └────────────────────────┘
│ rental_duration_days   │
└────────────────────────┘
```

## Error Handling

- All CLI commands return readable success/error messages
- Transactions ensure data consistency during sync
- Logging captures all operations for debugging

## Logs

Logs are written to `logs/sync.log` and also displayed in the console.

## License

ISC
