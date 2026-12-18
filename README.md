# GroupUp

**Find a group, meet your neighbors, and plan your next event.**

I built GroupUp, a Meetup-inspired app, as my first full-stack project in two weeks. This version keeps the original homepage illustration and brings group discovery, event planning, and member management together on desktop and mobile.

![GroupUp homepage with an interest and city search beside the original illustration](./docs/screenshots/home.jpg)

[Run locally](#run-locally) · [Explore the app](#explore-the-app) · [API guide](./ApiDocs.md) · [Database diagram](./groupup-wr-diagram.png)

## Run locally

Use Node.js 22.12 or newer and npm. From the repository root on Windows, run the following in PowerShell.

```powershell
.\install.cmd
.\start.cmd
```

On macOS or Linux, or to run the same steps directly with npm, use the following commands.

```sh
npm ci --include=dev
npm run build
npm start
```

Open [GroupUp on localhost](http://127.0.0.1:5037/). Express serves the app and API together. The first launch creates a local SQLite database and, if it has no users, adds sample groups, upcoming events, and demo accounts. Later starts keep your changes.

Choose **Log in** and select a demo account to try the app without registering.

| Demo account | Try it out |
| --- | --- |
| Organizer | Open Hudson Valley Hikers, create an event, or manage member roles. |
| Member | Check My events and open a reservation to see the cancellation flow. |
| Visitor | Find a public group to join, or request access to a private group. |

To start without sample data, set `DEMO_DATA=false` before the first launch. Optional settings are in [backend/.env.example](./backend/.env.example). Keep local settings in `backend/.env`.

## Explore the app

### Explore groups

Search by interest or city, switch between online and in-person groups, or return to groups you’ve joined.

![Filtering groups by Brooklyn and opening Brooklyn Clay Club](./docs/demos/find-a-group.gif)

<details>
<summary>Explore groups (still image)</summary>

![Explore groups with location and format filters and three local groups](./docs/screenshots/groups.jpg)

</details>

### Explore events

Filter by date and format. Each card shows the host group, start time, turnout, and price.

![Explore events with upcoming hikes, pottery classes, and live music](./docs/screenshots/events.jpg)

### Group details

Meet the organizer, read about the group, browse its events, and join. Private groups ask the organizer or a co-host to approve requests.

![Hudson Valley Hikers group page with its organizer and current membership](./docs/screenshots/group.jpg)

### Event details

Check the meeting place, schedule, and remaining seats. RSVP, join the waitlist when the event is full, or cancel an existing reservation.

![Reserving a spot on the Mount Beacon hike and finding the reservation in My events](./docs/demos/event-rsvp.gif)

<details>
<summary>Event details (still image)</summary>

![A morning on Mount Beacon with time, venue, capacity, and RSVP controls](./docs/screenshots/event.jpg)

</details>

### Memberships

Search by name or username and filter by role. Organizers can promote members to co-hosts.

![Group member directory showing the organizer, co-host, and members](./docs/screenshots/members.jpg)

### Attendance

See who’s coming. Hosts can review the waitlist and confirm attendees as places open.

![Event attendee directory with status filters and name search](./docs/screenshots/attendees.jpg)

## Development

The project uses JavaScript throughout. The [React frontend](./frontend/src) uses Vite, Redux, React Router, and responsive CSS. The [Express API](./backend/routes/api) uses Sequelize with SQLite locally and PostgreSQL in production.

| Command from the repository root | Purpose |
| --- | --- |
| `npm test` | Run API tests against an isolated in-memory database. |
| `npm run dev:backend` | Run Express with file watching. |
| `npm run dev:frontend` | Start Vite in a second terminal. Use its printed URL for live reload. |
| `npm run build` | Compile the frontend into `frontend/dist`. |
| `npm run db:migrate` | Apply pending migrations without starting the server or seeding data. |

For production, build with development dependencies installed, then run `npm start` with `NODE_ENV=production`, a PostgreSQL `DATABASE_URL`, and a random `JWT_SECRET` of at least 32 characters. Serve over HTTPS for secure cookies. Production skips the demo seed. Back up an existing database and resolve duplicate memberships or attendance records before applying the unique indexes.

The [animated demos](./docs/demos), [screenshots](./docs/screenshots), and [demo photos](./frontend/public/images/demo/CREDITS.md) are stored with the code. To refresh the gallery, replace the GIFs or JPEGs using the same filenames.

Built by [Wasiq Rashid](https://github.com/FatalBanana1) · [LinkedIn](https://www.linkedin.com/in/wasiq-rashid-fsd/)
