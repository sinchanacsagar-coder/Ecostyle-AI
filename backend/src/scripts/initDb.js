import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initDb() {
  const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  try {
    console.log('Executing database/schema.sql ...');
    await connection.query(schemaSql);
    console.log('Schema initialized successfully (14 tables created).');
  } finally {
    await connection.end();
  }
}

initDb().catch((err) => {
  console.error('Failed to initialize database:', err.message);
  console.error('Verify DB_HOST, DB_PORT, DB_USER, DB_PASSWORD in backend/.env and ensure MySQL is running.');
  process.exit(1);
});
