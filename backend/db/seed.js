const bcrypt = require('bcryptjs');
const { User, Group, Membership, GroupImage, Venue, Event, Attendance, EventImage, sequelize } = require('./models');

const people = [
  ['Walter White', 'heisenberg'], ['Cosmo Kramer', 'kramer'], ['Patrick Star', 'stardazed'],
  ['Stewie Griffin', 'thebaby'], ['Al Gore', 'goremania'], ['Hulk Hogan', 'hulkamania'],
  ['Roger Rabbit', 'rrspeed'], ['Bilbo Baggins', 'baggins'], ['Nina Park', 'ninapark'],
  ['Jasmine Reyes', 'jreyes'], ['Leo Chen', 'leoc'], ['Avery Brooks', 'averyb'],
  ['Amina Omar', 'aminao'], ['Sofia Ruiz', 'sofiar'], ['Kai Jones', 'kaijones'], ['Maya Collins', 'mayac'],
];

// Each listing pairs a group with its next meetup. Dates are relative to first launch.
const listings = [
  ['hiking', 'Hudson Valley Hikers', 'Beacon', 'A morning on Mount Beacon', 'Mount Beacon Trailhead, 788 Wolcott Ave', 9, 0,
    'We take the train out of the city for day hikes in the Hudson Highlands. Our pace is conversational and we always stop at the overlook for a snack.',
    'Meet at the trailhead by the map for a four-mile out-and-back hike. We’ll climb the old incline railway route and take a long break above the Hudson River. Bring water, a packed lunch and shoes with good grip.'],
  ['ceramics', 'Brooklyn Clay Club', 'Brooklyn', 'Pottery for beginners', 'Clay Studio, 38 Water St', 14, 25,
    'A neighborhood club for people who like getting their hands dirty. We trade glaze recipes, share studio time and learn from local ceramicists.',
    'Get a feel for the wheel, practice centering clay and throw a small bowl. The studio provides tools, clay and firing. Wear clothes that can get muddy.'],
  ['music', 'NYC Live Music Club', 'New York', 'Indie night on the Lower East Side', 'The Ballroom, 45 Delancey St', 19, 15,
    'From tiny basement shows to outdoor stages, we explore New York one gig at a time. Come solo and find someone to catch the next show with.',
    'Meet outside the venue thirty minutes before the first set. We’ll grab a spot together and stay for three local bands. Bring your ticket and photo ID.'],
  ['coffee', 'Coffee and Chill', 'Brooklyn', 'Coffee tasting in Williamsburg', 'Northside Coffee, 41 N 6th St', 10, 8,
    'An easygoing coffee club for neighbors and newcomers. We pick a different café every month and get to know the people behind the counter.',
    'Taste three single-origin coffees side by side. Our host will walk us through each roast, then we’ll compare notes over pastries at the communal table.'],
  ['art', 'Museum Explorers', 'New York', 'An afternoon at the Met', 'The Met, 1000 Fifth Ave', 13, 0,
    'We wander through the city’s art collections together, choosing just a few galleries per visit so there’s time to talk about what we see.',
    'Find us at the main entrance by the steps. We’ll start with the Impressionists, pair up to choose our favorite paintings and compare notes in the atrium. Museum admission is separate.'],
  ['games', 'NY Board Game Club', 'Queens', 'Board games and new friends', 'Community Room, 35 Broadway', 18, 0,
    'Join us for strategy games, party games and a little friendly competition. We teach the rules at every table, so beginners are always welcome.',
    'We’ll start with a round of Just One before splitting into small groups. Bring a favorite game to teach or take an open seat at a table.'],
  ['photo', 'Street Photography NYC', 'New York', 'Golden hour in SoHo', 'Prince St and Broadway', 16, 0,
    'A walking club for photographers of every level. We practice looking for light and capturing the small details that make each neighborhood unique.',
    'Meet by the subway entrance for a slow photo walk through SoHo. We’ll look for reflections and experiment with silhouettes. A phone camera works perfectly.'],
  ['hoops', 'Brooklyn Pickup Basketball', 'Brooklyn', 'Sunday pickup at the park', 'Pier 2, Brooklyn Bridge Park', 11, 0,
    'We play casual pickup games on waterfront courts around Brooklyn. Everyone rotates in and we make new teams after each game.',
    'Bring a light and a dark shirt for pickup at Pier 2. We’ll warm up together and play short games to eleven points so everyone has a turn on the court.'],
  ['books', 'One More Chapter', 'New York', 'The short story exchange', 'Online', 19, 0,
    'A monthly online book circle for New Yorkers and friends farther afield. Our members take turns picking short reads and leading the discussion.',
    'Pick a short story to recommend and bring a passage you love. We’ll each give a two-minute introduction and vote on next month’s read.'],
  ['pizza', 'The Slice Society', 'Queens', 'A slice tour of Astoria', 'Astoria Park, 19th St', 12, 0,
    'We’re on a very informal mission to try the best pizza in every borough. Expect lots of walking and strong opinions about crust.',
    'We’ll visit three family-run pizzerias on a leisurely walk through Astoria. Meet at the park entrance, bring cash for slices and save room for dessert.'],
];

module.exports = async function seed() {
  const users = await Promise.all(people.map(async ([name, username], index) => {
    const [firstName, lastName] = name.split(' ');
    const hashedPassword = await bcrypt.hash('password' + (index ? index + 1 : ''), 10);
    return { firstName, lastName, username, hashedPassword, email: username + '@example.com' };
  }));

  await sequelize.transaction(async transaction => {
    const accounts = await User.bulkCreate(users, { transaction, returning: true });
    for (const [i, row] of [...listings.entries()].reverse()) {
      const [slug, name, city, title, address, hour, price, about, description] = row;
      const type = address === 'Online' ? 'Online' : 'In person';
      const organizerId = accounts[i % 3 === 0 ? 0 : i + 4].id;
      const group = await Group.create({
        name, about, city, state: 'NY', organizerId, type, private: i === 5 || i === 8,
      }, { transaction });
      const groupId = group.id;
      const photo = '/images/demo/' + slug;
      await GroupImage.create({ groupId, preview: true, url: photo + '.jpg' }, { transaction });
      const members = accounts.filter(({ id }, index) => id === organizerId ||
        (index !== 3 && index < 15 - i % 6 && (index > 0 || i % 2 === 0)));
      await Membership.bulkCreate(members.map(({ id }, index) => ({
        groupId, userId: id, status: index === 2 && id !== organizerId ? 'co-host' : 'member',
      })), { transaction });
      if (group.private) await Membership.create({ groupId, userId: accounts[3].id, status: 'pending' }, { transaction });

      const venue = await Venue.create({ groupId, address, city, state: 'NY', lat: 0, lng: 0 }, { transaction });
      const startDate = new Date();
      startDate.setDate(startDate.getDate() + 2 + i * 2);
      if (slug === 'hoops') startDate.setDate(startDate.getDate() + (7 - startDate.getDay()) % 7);
      startDate.setHours(hour, 0, 0, 0);
      const event = await Event.create({
        groupId, venueId: venue.id, name: title, description, type, price, capacity: 16 + 2 * i,
        startDate, endDate: new Date(+startDate + (i ? 2 : 4) * 3600000),
      }, { transaction });
      const eventId = event.id;
      await EventImage.create({ eventId, preview: true, url: photo + '-event.jpg' }, { transaction });
      await Attendance.bulkCreate(members.filter(({ id }, j) => id === organizerId || j < members.length - 3)
        .map(({ id }) => ({ eventId, userId: id, status: 'attending' })), { transaction });
    }
  });
};
