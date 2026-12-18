const path = require('node:path');
const { Umzug, SequelizeStorage } = require('umzug');
const { production, demo } = require('../config');
const { sequelize, Sequelize, User } = require('./models');

async function migrate() {
  const schema = production ? process.env.SCHEMA || 'public' : undefined;
  if (schema && schema !== 'public') {
    await sequelize.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);
  }
  const migrator = new Umzug({
    migrations: {
      glob: ['*.js', { cwd: path.join(__dirname, 'migrations') }],
      resolve: ({ name, path: filename, context }) => ({
        name,
        up: () => require(filename).up(context, Sequelize),
      }),
    },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize, schema }),
    logger: undefined,
  });
  await migrator.up();
}
async function initialize() {
  await migrate();
  if (demo && (await User.count()) === 0) await require('./seed')();
}
module.exports = { migrate, initialize };
if (require.main === module) {
  migrate().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => sequelize.close());
}
