const { Group, Event, GroupImage, EventImage, User, Membership, Attendance, Venue, sequelize, Sequelize } = require('../../db/models');
const { check, id } = require('../../utils/validation');

async function find(Model, value, options = {}) {
  const item = await Model.findByPk(id(value), options);
  check(item, `${Model.name} not found.`, 404);
  return item;
}
async function role(group, user, transaction) {
  if (!user) return null;
  if (group.organizerId === user.id) return 'organizer';
  const membership = await Membership.findOne({ where: { groupId: group.id, userId: user.id }, transaction });
  return membership?.status ?? null;
}
const manages = status => ['organizer', 'co-host'].includes(status);
async function authorize(group, user, owner = false) {
  check(owner ? group.organizerId === user.id : manages(await role(group, user)), 'Organizer access required.', 403);
}

const organizer = { model: User, as: 'Organizer' };
const groupIncludes = [organizer, GroupImage, { model: Membership, attributes: ['userId', 'status', 'id'] }];
const eventIncludes = [EventImage, { model: Group, include: [organizer, GroupImage] }, Venue,
  { model: Attendance, attributes: ['userId', 'status', 'id'] }];
function cover(list) {
  return (list.find(item => item.preview) || list[0])?.url || null;
}
function groupView(group, user) {
  const { Memberships, ...data } = group.toJSON();
  const active = Memberships.filter(m => m.status !== 'pending');
  return {
    ...data, previewImage: cover(data.GroupImages),
    numMembers: new Set([data.organizerId, ...active.map(m => m.userId)]).size,
    role: user?.id === data.organizerId ? 'organizer' : Memberships.find(m => m.userId === user?.id)?.status || null,
  };
}
function eventView(event, user) {
  const { Attendances, ...data } = event.toJSON();
  return {
    ...data, previewImage: cover(data.EventImages) || cover(data.Group.GroupImages),
    numAttending: Attendances.filter(a => a.status === 'attending').length,
    attendance: Attendances.find(a => a.userId === user?.id)?.status || null,
  };
}
async function groupDetail(value, user) {
  return groupView(await find(Group, value, { include: groupIncludes }), user);
}
async function eventDetail(value, user) {
  const event = await find(Event, value, { include: eventIncludes });
  return { ...eventView(event, user), role: await role(event.Group, user) };
}
// Serialize seat checks and updates on SQLite. PostgreSQL locks the relevant row.
const write = callback => sequelize.transaction(
  sequelize.getDialect() === 'sqlite' ? { type: Sequelize.Transaction.TYPES.IMMEDIATE } : {}, callback,
);
module.exports = { find, role, manages, authorize, groupIncludes, eventIncludes,
  groupView, eventView, eventDetail, groupDetail, write };
