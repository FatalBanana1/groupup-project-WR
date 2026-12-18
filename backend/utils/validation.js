function check(valid, message, status = 400) {
  if (!valid) throw Object.assign(new Error(message), { status });
}
function id(value) {
  check(/^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value)), 'Invalid ID.');
  return Number(value);
}
function text(value, label, min = 1, max = 255) {
  const result = typeof value === 'string' ? value.trim() : '';
  check(result.length >= min && result.length <= max, `${label} must be ${min}–${max} characters.`);
  return result;
}
function choice(value, choices) {
  check(choices.includes(value), `Choose ${choices.join(' or ')}.`);
  return value;
}
function number(value, label, min, max) {
  const result = Number(value);
  check(['string', 'number'].includes(typeof value) && String(value).trim() && Number.isFinite(result)
    && result >= min && result <= max, `${label} must be between ${min} and ${max}.`);
  return result;
}
function location(body) {
  const state = text(body.state, 'State', 2, 2).toUpperCase();
  check(/^[A-Z]{2}$/.test(state), 'Use a two-letter state code.');
  return { city: text(body.city, 'City', 1, 90), state };
}
function venue(body) {
  return {
    ...location(body),
    address: text(body.address, 'Address'),
    lat: number(body.lat ?? 0, 'Latitude', -90, 90),
    lng: number(body.lng ?? 0, 'Longitude', -180, 180),
  };
}
const format = value => choice(value, ['In person', 'Online']);
function group(body) {
  check(typeof body.private === 'boolean', 'Select group visibility.');
  return {
    ...location(body), name: text(body.name, 'Name', 2, 60), about: text(body.about, 'About', 50, 1000),
    type: format(body.type), private: body.private,
  };
}
function event(body, original) {
  const startDate = new Date(body.startDate);
  const endDate = new Date(body.endDate);
  check(body.startDate && body.endDate && endDate > startDate, 'End time must be after start time.');
  check(+startDate === +original?.startDate || +startDate > Date.now(), 'Choose a future start time.');
  const capacity = number(body.capacity, 'Capacity', 1, 100000);
  check(Number.isInteger(capacity), 'Capacity must be a whole number.');
  const price = number(body.price, 'Ticket price', 0, 100000);
  check(Math.abs(price * 100 - Math.round(price * 100)) < 1e-6, 'Use at most two decimal places.');
  return {
    name: text(body.name, 'Name', 2, 100), description: text(body.description, 'Description', 10, 1000),
    type: format(body.type), startDate, endDate, price, capacity,
  };
}
function image(value) {
  const url = text(value, 'Image URL');
  check(URL.canParse(url) && new URL(url).protocol === 'https:', 'Use an HTTPS image URL.');
  return url;
}
module.exports = { check, id, text, choice, number, location, venue, group, event, image };
