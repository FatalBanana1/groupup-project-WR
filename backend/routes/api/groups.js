const router = require('express').Router();
const { Group, GroupImage, Venue, Membership } = require('../../db/models');
const { find, authorize, groupIncludes, groupView, groupDetail, write } = require('./shared');
const { auth } = require('../../utils/auth');
const { setCover } = require('./images');
const validate = require('../../utils/validation');

async function list(req, res) {
  const search = String(req.query.name || req.query.q || '').trim().toLowerCase();
  const groups = await Group.findAll({ include: groupIncludes, order: [['id', 'DESC']] });
  const Groups = groups.map(item => groupView(item, req.user)).filter(group =>
    (req.path !== '/groups/current' || group.role) &&
    [group.name, group.city, group.state].some(value => value.toLowerCase().includes(search)));
  res.json({ Groups });
}
router.get('/groups/current', auth, list);
router.get('/groups', list);
router.get('/groups/:id', async ({ params, user }, res) => res.json(await groupDetail(params.id, user)));

router.post('/groups', async ({ body, user }, res) => {
  const values = validate.group(body);
  const group = await write(async transaction => {
    const created = await Group.create({ ...values, organizerId: user.id }, { transaction });
    await Membership.create({ groupId: created.id, userId: user.id, status: 'member' }, { transaction });
    await setCover(GroupImage, { groupId: created.id }, body.previewImage, transaction);
    return created;
  });
  res.status(201).json(await groupDetail(group.id, user));
});
router.put('/groups/:id', async ({ params, body, user }, res) => {
  const group = await find(Group, params.id);
  await authorize(group, user, true);
  const values = validate.group({ ...group.toJSON(), ...body });
  await write(async transaction => {
    await group.update(values, { transaction });
    await setCover(GroupImage, { groupId: group.id }, body.previewImage, transaction);
  });
  res.json(await groupDetail(group.id, user));
});
router.delete('/groups/:id', async ({ params, user }, res) => {
  const group = await find(Group, params.id);
  await authorize(group, user, true);
  await Group.destroy({ where: { id: group.id } });
  res.sendStatus(204);
});

router.get('/groups/:id/venues', async ({ params }, res) => {
  const group = await find(Group, params.id);
  res.json({ Venues: await Venue.findAll({ where: { groupId: group.id } }) });
});
router.post('/groups/:id/venues', async ({ params, body, user }, res) => {
  const group = await find(Group, params.id);
  await authorize(group, user);
  res.status(201).json(await Venue.create({ groupId: group.id, ...validate.venue(body) }));
});
router.put('/venues/:id', async ({ params, body, user }, res) => {
  const venue = await find(Venue, params.id);
  await authorize(await find(Group, venue.groupId), user);
  res.json(await venue.update(validate.venue({ ...venue.toJSON(), ...body })));
});
module.exports = router;
