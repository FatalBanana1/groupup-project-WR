const router = require('express').Router();
const { Group, Event, Membership, Attendance, User } = require('../../db/models');
const { find, role, manages, write } = require('./shared');
const { check, choice, id } = require('../../utils/validation');

const resources = [
  { path: '/groups/:id', list: 'members', action: 'membership', key: 'groupId', Parent: Group, Entry: Membership },
  { path: '/events/:id', list: 'attendees', action: 'attendance', key: 'eventId', Parent: Event, Entry: Attendance },
];

for (const { path, list, action, key, Parent, Entry } of resources) {
  const isEvent = Parent === Event;
  const confirmed = isEvent ? 'attending' : 'member';
  const statuses = [confirmed, isEvent ? 'waitlist' : 'co-host'];
  const listName = isEvent ? 'Attendees' : 'Members';

  router.get(path + '/' + list, async ({ params, user }, res) => {
    const parent = await find(Parent, params.id);
    const group = isEvent ? await find(Group, parent.groupId) : parent;
    const viewer = await role(group, user);
    const records = await Entry.findAll({ where: { [key]: parent.id }, include: [User], order: [['id', 'ASC']] });
    const people = records.filter(row => {
      if (manages(viewer) || user?.id === row.userId) return true;
      if (group.private && viewer !== 'member') return false;
      return statuses.includes(row.status) && row.status !== 'waitlist';
    }).map(row => {
      const status = !isEvent && row.userId === group.organizerId ? 'organizer' : row.status;
      return { ...row.User.toJSON(), status, [Entry.name]: { status } };
    });
    res.json({ [listName]: people, role: viewer });
  });

  async function change({ params, user, body, method }, res) {
    const joining = method === 'POST';
    const removing = method === 'DELETE';
    const userId = joining ? user.id : id(body.userId ?? body.memberId ?? user.id);
    const result = await write(async transaction => {
      const parent = await find(Parent, params.id, { lock: true, transaction });
      const group = isEvent ? await find(Group, parent.groupId, { transaction }) : parent;
      const viewer = await role(group, user, transaction);
      const self = userId === user.id;
      const where = { [key]: parent.id, userId };
      const current = await Entry.findOne({ where, transaction });
      check(isEvent || userId !== group.organizerId, 'The organizer must stay in the group.', 403);
      if (!joining && !(removing && self)) {
        check(manages(viewer), 'Organizer access required.', 403);
        if (!isEvent && viewer !== 'organizer') {
          check(current?.status !== 'co-host' && body.status !== 'co-host', 'Only organizers manage co-hosts.', 403);
        }
      }
      if (!joining) check(current, 'Request not found.', 404);
      if (removing) return current.destroy({ transaction });

      if (joining) check(!current, 'You already signed up.', 409);
      let status = joining ? (group.private && !isEvent ? 'pending' : confirmed) : choice(body.status, statuses);
      if (isEvent) {
        check(+parent.startDate > Date.now(), 'This event has already started.');
        if (joining && group.private) check(manages(viewer) || viewer === 'member', 'Join the private group first.', 403);
        if (status === 'attending' && current?.status !== status) {
          const count = await Attendance.count({ where: { eventId: parent.id, status }, transaction });
          if (count >= parent.capacity) {
            check(joining, 'There are no open spots.', 409);
            status = 'waitlist';
          }
        }
      }
      return joining ? Entry.create({ ...where, status }, { transaction }) : current.update({ status }, { transaction });
    });
    if (removing) return res.sendStatus(204);
    res.status(joining ? 201 : 200).json(result);
  }
  router.route(path + '/' + action).post(change).put(change).delete(change);
}
module.exports = router;
