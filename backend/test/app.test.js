const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
process.env.NODE_ENV = 'test';
process.env.DEMO_DATA = 'true';
const request = require('supertest');
const app = require('../app');
const { initialize } = require('../db/migrate');
const { sequelize, Group } = require('../db/models');

async function client(credential, password) {
  const agent = request.agent(app);
  const { body } = await agent.get('/api/session').expect(200);
  const call = (method, path, data = {}) => agent[method]('/api/' + path).set('X-CSRF-Token', body.csrfToken).send(data);
  const api = {
    get: path => agent.get('/api/' + path),
    post: (path, data) => call('post', path, data),
    put: (path, data) => call('put', path, data),
    delete: (path, data) => call('delete', path, data),
  };
  if (credential) {
    const result = await api.post('session', { credential, password }).expect(200);
    api.user = result.body.user;
  }
  return api;
}
let owner, visitor, guest;
const group = {
  name: 'Test hiking club', type: 'In person', private: true, city: 'Beacon', state: 'ny',
  about: 'This group meets for long walks along the river every summer.',
};
const event = {
  name: 'Trail day', type: 'In person', description: 'Bring a lunch and water.', capacity: 1, price: 0,
  startDate: new Date(Date.now() + 86400000), endDate: new Date(Date.now() + 90000000),
  venue: { address: '1 Main St', city: 'Beacon', state: 'NY' },
};
before(async () => {
  await initialize();
  owner = await client('heisenberg', 'password');
  visitor = await client('thebaby', 'password4');
  guest = await client();
});
after(() => sequelize.close());

test('startup is repeatable, search works and public reads do not expose credentials', async () => {
  await initialize();
  assert.equal(await Group.count(), 10);
  const groups = await guest.get('groups?name=hikers').expect(200);
  assert.equal(groups.body.Groups.length, 1);
  const id = groups.body.Groups[0].id;
  const list = await guest.get('groups/' + id + '/members').expect(200);
  assert.ok(list.body.Members.length > 1);
  assert.doesNotMatch(JSON.stringify([list.body, groups.body, owner.user]), /hashedPassword|email|password/i);
  await guest.get('groups/9999').expect(404);
  await guest.get('groups/nan').expect(400);
  await guest.get('does-not-exist').expect(404);
});

test('CSRF, authentication, registration and sign out', async () => {
  await request(app).post('/api/groups').send(group).expect(403);
  await guest.post('groups', group).expect(401);
  const account = { username: 'alex', firstName: 'Alex', lastName: 'Smith', email: 'alex@example.com', password: 'testing-account' };
  const fresh = await client();
  await fresh.post('users', account).expect(201);
  await fresh.get('groups/current').expect(200);
  await fresh.delete('session').expect(200);
  await fresh.get('groups/current').expect(401);
  await fresh.post('users', account).expect(409);
  await fresh.post('session', { credential: account.email, password: 'wrong' }).expect(401);
  await fresh.post('session', { credential: account.email, password: account.password }).expect(200);
});

test('private requests, approvals, promotion, image rights, editing and leaving', async () => {
  await owner.post('groups', { ...group, about: 'short' }).expect(400);
  await owner.post('groups', { ...group, previewImage: 'javascript:bad' }).expect(400);
  assert.equal(await Group.count(), 10);
  const { body } = await owner.post('groups', group).expect(201);
  assert.equal(body.numMembers, 1);
  const path = 'groups/' + body.id;
  await visitor.put(path, { name: 'No' }).expect(403);
  await owner.put(path, { name: 'New name' }).expect(200);
  await visitor.delete(path).expect(403);
  await visitor.post(path + '/events', event).expect(403);
  const membership = path + '/membership';
  const pending = await visitor.post(membership).expect(201);
  assert.equal(pending.body.status, 'pending');
  assert.equal((await guest.get(path + '/members')).body.Members.length, 0);
  assert.equal((await owner.get(path)).body.numMembers, 1);
  await visitor.post(membership).expect(409);
  const promotion = { memberId: visitor.user.id, status: 'co-host' };
  await visitor.put(membership, promotion).expect(403);
  await owner.put(membership, promotion).expect(200);
  assert.equal((await owner.get(path)).body.numMembers, 2);
  const image = await visitor.post(path + '/images', { url: 'https://example.com/image.jpg', preview: true }).expect(201);
  await visitor.delete('group-images/' + image.body.id).expect(204);
  await visitor.delete(membership).expect(204);
  await owner.delete(membership).expect(403);
  await owner.delete(path).expect(204);
  await owner.get(path).expect(404);
});

test('events validate dates, prevent overbooking, allow cancellations and cascade deletes', async () => {
  const created = await owner.post('groups', { ...group, private: false }).expect(201);
  const base = 'groups/' + created.body.id;
  await owner.post(base + '/events', { ...event, endDate: event.startDate }).expect(400);
  const meetup = await owner.post(base + '/events', event).expect(201);
  const path = 'events/' + meetup.body.id;
  await visitor.put(path, { capacity: 3 }).expect(403);
  await owner.put(path, { name: 'Another walk' }).expect(200);
  await visitor.post(path + '/attendance').expect(201);
  await visitor.post(path + '/attendance').expect(409);
  const waiting = await owner.post(path + '/attendance').expect(201);
  assert.equal(waiting.body.status, 'waitlist');
  assert.equal((await guest.get(path + '/attendees')).body.Attendees.length, 1);
  await owner.put(path + '/attendance', { status: 'attending' }).expect(409);
  await visitor.delete(path + '/attendance').expect(204);
  await owner.put(path + '/attendance', { status: 'attending' }).expect(200);
  await visitor.delete(path).expect(403);
  await owner.delete(base).expect(204);
  await guest.get(path).expect(404);
});
