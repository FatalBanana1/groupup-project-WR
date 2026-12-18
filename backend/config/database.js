const { dbFile } = require('./index');
module.exports = {
  development: { dialect: 'sqlite', storage: dbFile, logging: false },
  test: { dialect: 'sqlite', storage: ':memory:', logging: false },
  production: {
    use_env_variable: 'DATABASE_URL',
    dialect: 'postgres',
    logging: false,
    define: { schema: process.env.SCHEMA || 'public' },
    dialectOptions: process.env.PGSSLMODE === 'require' ? { ssl: true } : {},
  },
};
