const path = require('node:path');
const { randomBytes } = require('node:crypto');
require('dotenv').config({ path: [path.join(__dirname, '../.env'), path.join(__dirname, '../../.env')], quiet: true });

const production = process.env.NODE_ENV === 'production';
if (production && (!process.env.DATABASE_URL || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('Set DATABASE_URL and a random JWT_SECRET of at least 32 characters before starting production.');
}
if (production && process.env.SCHEMA && !/^[a-zA-Z_][a-zA-Z_0-9]*$/.test(process.env.SCHEMA)) {
  throw new Error('Invalid database schema.');
}
module.exports = {
  production,
  port: Number(process.env.PORT || 5037),
  secret: process.env.JWT_SECRET || randomBytes(32).toString('hex'),
  dbFile: process.env.DB_FILE || path.join(__dirname, '../db/groupup.db'),
  demo: !production && process.env.DEMO_DATA !== 'false',
};
