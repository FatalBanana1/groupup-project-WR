const router = require('express').Router();
const { Event, Group, EventImage, Venue, Attendance } = require('../../db/models');
const { authorize, find, eventIncludes, eventView, eventDetail, write } = require('./shared');
const { setCover } = require('./images');
const validate = require('../../utils/validation');

router.get(['/events', '/groups/:id/events'], async ({ params, query, user }, res) => {
  const where = params.id ? { groupId: (await find(Group, params.id)).id } : {};
  const rows = await Event.findAll({ where, include: eventIncludes, order: [['startDate', 'ASC'], ['id', 'ASC']] });
  const term = String(query.name || '').trim().toLowerCase();
  res.json({ Events: rows.filter(row => row.name.toLowerCase().includes(term)).map(row => eventView(row, user)) });
});
router.get('/events/:id', async ({ params, user }, res) => res.json(await eventDetail(params.id, user)));

async function chooseVenue(group, body, type, event, transaction) {
  if (body.venueId != null || (!body.venue && event && event.type === type)) {
    const venue = await find(Venue, body.venueId ?? event.venueId, { transaction });
    validate.check(venue.groupId === group.id, 'Choose a venue belonging to this group.');
    return venue.id;
  }
  const values = validate.venue(type === 'Online'
    ? { address: 'Online', city: group.city, state: group.state } : body.venue || {});
  const [venue] = await Venue.findOrCreate({ where: { groupId: group.id, ...values }, transaction });
  return venue.id;
}
async function save({ params, body, user, method }, res) {
  const editing = method === 'PUT';
  const original = editing ? await find(Event, params.id) : null;
  const group = await find(Group, original?.groupId || params.id);
  await authorize(group, user);
  const values = validate.event({ ...original?.toJSON(), ...body }, original);
  const saved = await write(async transaction => {
    if (editing) {
      await original.reload({ transaction, lock: true });
      const attending = await Attendance.count({ where: { eventId: original.id, status: 'attending' }, transaction });
      validate.check(attending <= values.capacity, 'Capacity cannot be smaller than the attendee list.');
    }
    values.venueId = await chooseVenue(group, body, values.type, original, transaction);
    const event = editing ? await original.update(values, { transaction })
      : await Event.create({ ...values, groupId: group.id }, { transaction });
    await setCover(EventImage, { eventId: event.id }, body.previewImage, transaction);
    return event;
  });
  res.status(editing ? 200 : 201).json(await eventDetail(saved.id, user));
}
router.post('/groups/:id/events', save);
router.put('/events/:id', save);
router.delete('/events/:id', async ({ params, user }, res) => {
  const event = await find(Event, params.id);
  await authorize(await find(Group, event.groupId), user);
  await Event.destroy({ where: { id: event.id } });
  res.sendStatus(204);
});
module.exports = router;
