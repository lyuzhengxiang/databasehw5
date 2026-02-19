import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { program } from './commands';

// Load environment variables
dotenv.config();

// Run the CLI
program.parse(process.argv);
