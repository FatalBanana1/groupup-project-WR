const keys = [
  ['Memberships', 'groupId', 'unique_group_member'],
  ['Attendances', 'eventId', 'unique_event_attendee'],
];
const table = tableName => ({ tableName, schema: process.env.NODE_ENV === 'production' ? process.env.SCHEMA : undefined });

module.exports = {
  async up(db) {
    await db.sequelize.transaction(async transaction => {
      for (const [name, parent, index] of keys) {
        await db.addIndex(table(name), [parent, 'userId'], { name: index, unique: true, transaction });
      }
    });
  },
  async down(db) {
    for (const [name, , index] of keys) await db.removeIndex(table(name), index);
  },
};
