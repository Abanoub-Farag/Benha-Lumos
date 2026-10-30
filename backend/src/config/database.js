import pg from 'pg';
import config from './env.js';

const { Pool } = pg;

const pool = new Pool(config.db);

export default pool;
