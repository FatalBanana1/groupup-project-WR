# GroupUp API

The React app uses the same origin as the Express API. Paths below start at `/api`. Requests and responses use JSON. A successful creation returns 201, a deletion returns 204, and other successful requests return 200. Errors include a `message`.

## Session

Call `GET /api/session` first. Keep its cookies and send the returned `csrfToken` in the `X-CSRF-Token` header on POST, PUT and DELETE, including login and registration. A missing token returns 403. All writes other than authentication require a signed-in user.

| Method | Path | Input or result |
| --- | --- | --- |
| GET | /session | Current `user` or null, `csrfToken` and demo availability |
| POST | /session | `credential` (email or username) and `password` |
| DELETE | /session | Clears the session and returns `{ "user": null }` |
| POST | /users | `firstName`, `lastName`, `username`, `email`, `password`. Signs in the new user. |

## Groups and events

| Method | Path | Behavior |
| --- | --- | --- |
| GET | /groups | Returns `Groups`. Optional `name` matches group name, city or state. |
| GET | /groups/current | Groups organized, joined or requested by the current user |
| GET | /groups/:id | Group with organizer, cover, photos, confirmed member count and viewer role |
| POST | /groups | Creates a group and adds the organizer as a member |
| PUT, DELETE | /groups/:id | Updates or deletes the group. Organizer only. |
| GET | /events | Returns `Events` in start-time order. Optional `name` filters the list. |
| GET, POST | /groups/:id/events | Lists events or creates one for the group |
| GET | /events/:id | Event with group, venue, photos, attendance count and viewer status |
| PUT, DELETE | /events/:id | Updates or deletes an event |
| GET, POST | /groups/:id/venues | Lists or creates venues for a group |
| PUT | /venues/:id | Updates a venue |
| POST | /groups/:id/images, /events/:id/images | Adds an HTTPS `url` and optional `preview` boolean |
| DELETE | /group-images/:id, /event-images/:id | Deletes a photo by image ID |

The organizer and co-hosts can manage events, venues and photos. Group and event updates accept partial fields. Both listing types accept an optional HTTPS `previewImage`.

### Example group

```json
{
  "name": "City Sketch Club",
  "about": "We meet in a different park each week to sketch the city together.",
  "city": "Brooklyn",
  "state": "NY",
  "type": "In person",
  "private": false
}
```

### Example event

Choose a future start and a later end using ISO timestamps. An in-person event takes either a venue belonging to the group (`venueId`) or a `venue` object. Online events use `"type": "Online"` and can omit the venue.

```json
{
  "name": "Waterfront sketch walk",
  "description": "Bring a pencil, a sketchbook and a folding chair.",
  "type": "In person",
  "startDate": "2030-06-01T16:00:00Z",
  "endDate": "2030-06-01T18:00:00Z",
  "capacity": 12,
  "price": 0,
  "venue": { "address": "Pier 1", "city": "Brooklyn", "state": "NY" }
}
```

## Members and attendees

| Method | Path | Behavior |
| --- | --- | --- |
| GET | /groups/:id/members | Returns visible `Members` and viewer role |
| POST | /groups/:id/membership | Joins a public group or requests access to a private one |
| PUT | /groups/:id/membership | Supply `userId` and `status` of `member` or `co-host` |
| DELETE | /groups/:id/membership | Withdraws a request, leaves, or removes a member |
| GET | /events/:id/attendees | Returns visible `Attendees` and viewer role |
| POST | /events/:id/attendance | Reserves an open spot or joins the waitlist |
| PUT | /events/:id/attendance | Supply `userId` and `status` of `attending` or `waitlist` |
| DELETE | /events/:id/attendance | Cancels a reservation or removes an attendee |

Omit `userId` when leaving or cancelling your own reservation. Organizers and co-hosts can approve or remove other participants. Only the organizer can change co-host roles. A private group requires approved membership to RSVP or see other participants. The organizer stays in the group. Waitlisted people do not take up seats until a host confirms them.

[View the database diagram](./groupup-wr-diagram.png)
