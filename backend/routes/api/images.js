const router = require('express').Router();
const { Group, Event, GroupImage, EventImage } = require('../../db/models');
const { find, authorize, write } = require('./shared');
const { image } = require('../../utils/validation');

async function setCover(Model, where, input, transaction) {
  if (input === undefined) return;
  const current = await Model.findOne({ where: { ...where, preview: true }, transaction });
  if (!input) return current?.destroy({ transaction });
  if (current?.url === input) return;
  const url = image(input);
  if (current) await current.update({ url }, { transaction });
  else await Model.create({ ...where, url, preview: true }, { transaction });
}

for (const [kind, Parent, Photo] of [['group', Group, GroupImage], ['event', Event, EventImage]]) {
  const key = kind + 'Id';
  async function permission(value, user) {
    const parent = await find(Parent, value);
    await authorize(kind === 'group' ? parent : await find(Group, parent.groupId), user);
    return parent.id;
  }
  router.post(`/${kind}s/:id/images`, async ({ params, body, user }, res) => {
    const where = { [key]: await permission(params.id, user) };
    const url = image(body.url);
    const preview = body.preview === true;
    const result = await write(async transaction => {
      if (preview) await Photo.update({ preview: false }, { where, transaction });
      return Photo.create({ ...where, url, preview }, { transaction });
    });
    res.status(201).json(result);
  });
  router.delete(`/${kind}-images/:id`, async ({ params, user }, res) => {
    const photo = await find(Photo, params.id);
    await permission(photo[key], user);
    await photo.destroy();
    res.sendStatus(204);
  });
}
module.exports = router;
module.exports.setCover = setCover;
