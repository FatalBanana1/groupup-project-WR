import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CalendarDays, MapPin, Users, Lock, Globe2, ArrowRight, Plus, Pencil, Clock3, Trash2, Ticket, Search, UserCheck } from 'lucide-react';
import { useAccount, useData, canManage, cost, place, date, time, count, nameOf, api } from './state';
import { Status, Back, Avatar, Photo, More, Cards } from './ui';

function useListing(kind, includeEvents = false) {
  const { id } = useParams();
  const event = kind === 'events';
  const base = kind + '/' + id;
  const roster = event ? 'attendees' : 'members';
  const { data, error } = useData(base, base + '/' + roster, ...(includeEvents && !event ? [base + '/events'] : []));
  return {
    item: data?.[0], people: data?.[1][event ? 'Attendees' : 'Members'], events: data?.[2]?.Events,
    base, event, roster, error,
  };
}
function Host({ group }) {
  return <div className="row host">
    <Avatar person={group.Organizer} size={46} />
    <div><small>Organized by</small><strong>{nameOf(group.Organizer)}</strong></div>
  </div>;
}
function Join({ item, event, base }) {
  const { gated, open, refresh } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const status = event ? item.attendance : item.role;
  const target = base + (event ? '/attendance' : '/membership');
  if (event && Date.parse(item.startDate) <= Date.now()) return <p>Registration has closed</p>;
  if (event && item.Group.private && (!item.role || item.role === 'pending')) {
    return <Link className="secondary" to={'/groups/' + item.groupId}>Visit private group<ArrowRight size={16} /></Link>;
  }
  if (!event && status === 'organizer') return <button className="primary" onClick={() => open('event', { group: item })}><Plus size={18} />Create event</button>;
  const cancel = status === 'pending' ? 'Withdraw request' : event ?
    status === 'waitlist' ? 'Leave waitlist' : 'Cancel RSVP' : 'Leave group';
  const text = event ? item.numAttending >= item.capacity ? 'Join waitlist' : 'Attend event' :
    item.private ? 'Request to join' : 'Join group';
  const join = async () => {
    if (status) return open('confirm', { title: cancel, target, detail: item.name });
    setBusy(true);
    try { await api(target, 'POST'); refresh(); } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };
  return <>
    {status && <span className="badge"><UserCheck size={16} />{status}</span>}
    <button disabled={busy} className={status ? 'secondary' : 'primary'} onClick={() => gated(join)}>
      {status ? cancel : text}
    </button>
    {error && <p role="alert">{error}</p>}
  </>;
}

export function Detail({ kind }) {
  const { item, people, events, event, roster, base, error } = useListing(kind, true);
  const { open } = useAccount();
  const [past, setPast] = useState(false);
  if (!item) return <Status error={error} />;
  const group = event ? item.Group : item;
  const manage = canManage(item.role);
  const edit = event ? manage : item.role === 'organizer';
  const active = people.filter(p => !['pending', 'waitlist'].includes(p.status));
  const total = event ? item.numAttending : item.numMembers;
  const listed = events?.filter(e => (Date.parse(e.startDate) <= Date.now()) === past);
  const photos = item[event ? 'EventImages' : 'GroupImages'];
  const extras = photos.filter(photo => photo.url !== item.previewImage);
  return <div className="wrap detail">
    <div className="row spread toolbar">
      <Back to={'/' + kind}>All {kind}</Back>
      <div className="row">
        {edit && <>
          <button className="text-link" onClick={() => open(event ? 'event' : 'group', { item, group })}>
            <Pencil size={16} />Edit {event ? 'event' : 'group'}
          </button>
          <button className="icon" aria-label="Delete listing" onClick={() => open('confirm', {
            target: base, title: event ? 'Delete event' : 'Delete group',
            detail: item.name + (event ? ' and its RSVPs will be deleted.' : ' and all its events will be deleted.'), redirect: '/' + kind,
          })}><Trash2 size={17} /></button>
        </>}
      </div>
    </div>
    <section className="pair lead">
      <div className="large-cover"><Photo item={item} eager /></div>
      <div>
        {event ? <Link className="eyebrow row" to={'/groups/' + group.id}><Users />{group.name}</Link> :
          <span className="eyebrow row">{group.private ? <Lock /> : <Globe2 />}{group.private ? 'Private' : 'Public'} group</span>}
        <h1>{item.name}</h1>
        <div className="facts">
          {event && <>
            <span><CalendarDays />{date(item.startDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
            <span><Clock3 />{time(item.startDate)} – {date(item.startDate) !== date(item.endDate) && date(item.endDate) + ', '}{time(item.endDate)}</span>
          </>}
          <span><MapPin />{event && item.type !== 'Online' ? item.Venue.address + ', ' + place(item.Venue) : place(item)}</span>
          <Link to={`/${base}/${roster}`}><Users />{event ? `${total} of ${item.capacity} spots filled` : count(total, 'member')}</Link>
          {event ? <span><Ticket />{cost(item.price)}</span> : <Host group={group} />}
        </div>
        <div className="row controls">
          <Join item={item} base={base} event={event} />
          {!event && item.role === 'co-host' && <button className="primary" onClick={() => open('event', { group })}>Create event</button>}
        </div>
      </div>
    </section>
    <div className="pair story">
      <section><h2>About this {event ? 'event' : 'group'}</h2>
        <p>{event ? item.description : item.about}</p>
        {(extras.length > 0 || manage) && <div className="gallery">
          {extras.map(photo => <figure key={photo.id}>
            <a href={photo.url} target="_blank" rel="noreferrer"><img src={photo.url} alt={item.name} /></a>
            {manage && <button className="icon" aria-label="Remove photo" onClick={() => open('confirm', {
              title: 'Remove photo', target: (event ? 'event' : 'group') + '-images/' + photo.id, detail: item.name,
            })}><Trash2 size={16} /></button>}
          </figure>)}
          {manage && <button className="text-link" onClick={() => open('photo', { target: base + '/images' })}><Plus size={17} />Add a photo</button>}
        </div>}
      </section>
      <aside>
        {event && <Host group={group} />}
        <div className="row spread"><h3>{event ? 'Attendees' : 'Members'} ({total})</h3>
          <More to={`/${base}/${roster}`}>{manage ? 'Manage' : 'View all'}</More></div>
        {active.length ? <div className="faces row">{active.slice(0, 6).map(person => <Avatar key={person.id} person={person} />)}
          {active.length > 6 && <span>+{active.length - 6}</span>}</div> :
          <p>{total ? 'Join the group to see this list.' : 'Be the first to join.'}</p>}
      </aside>
    </div>
    {!event && <section className="related">
      <div className="row spread section-title"><h2>{past ? 'Past' : 'Upcoming'} events</h2>
        <button className="text-link" onClick={() => setPast(!past)}>{past ? 'Upcoming events' : 'Past events'}</button></div>
      {listed.length ? <Cards items={listed} event /> : <p>No {past ? 'past' : 'upcoming'} events.</p>}
    </section>}
  </div>;
}

export function People({ kind }) {
  const { item, event, roster, people, base, error } = useListing(kind);
  const { open, user } = useAccount();
  const [query, set] = useState('');
  const [tab, select] = useState('All');
  if (!item) return <Status error={error} />;
  const manage = canManage(item.role);
  const group = event ? item.Group : item;
  const allowed = !group.private || manage || item.role === 'member';
  const title = event ? 'Attendees' : 'Members';
  const target = base + (event ? '/attendance' : '/membership');
  const roles = event ? ['attending', 'waitlist', 'pending'] : ['organizer', 'co-host', 'member', 'pending'];
  const filtered = people.filter(p => (tab === 'All' || p.status === tab) &&
    (nameOf(p) + ' ' + p.username).toLowerCase().includes(query.toLowerCase().trim()));
  const actions = person => {
    if (!manage || person.status === 'organizer' || (person.status === 'co-host' && item.role !== 'organizer')) return null;
    const change = (title, status) => open('confirm', {
      target, title, detail: nameOf(person), method: status ? 'PUT' : 'DELETE', body: { userId: person.id, status },
    });
    const requested = ['pending', 'waitlist'].includes(person.status);
    return <div className="row">
      {requested ? <button className="text-link" onClick={() => change('Approve', event ? 'attending' : 'member')}>Approve</button>
        : !event && item.role === 'organizer' && (person.status === 'co-host' ?
          <button className="text-link" onClick={() => change('Make member', 'member')}>Make member</button> :
          <button className="text-link" onClick={() => change('Make co-host', 'co-host')}>Make co-host</button>)}
      <button className="icon" aria-label={'Remove ' + nameOf(person)} onClick={() => change('Remove ' + (event ? 'attendee' : 'member'))}><Trash2 size={16} /></button>
    </div>;
  };
  return <div className="wrap people">
    <Back to={'/' + base}>{event ? 'Event details' : 'Group details'}</Back>
    <div className="row summary">
      <div><Photo item={item} eager /></div>
      <div><Link className="eyebrow" to={'/' + base}>{item.name}</Link>
        <h1>{title} <span>{event ? item.numAttending : item.numMembers}</span></h1></div>
    </div>
    {allowed ? <>
      <div className="row spread tools">
        <div className="row pills">{['All', ...roles.filter(role => people.some(p => p.status === role))].map(role =>
          <button key={role} aria-pressed={tab === role} onClick={() => select(role)}>{role}</button>)}</div>
        <label className="search"><Search /><input type="search" aria-label={'Search ' + roster} placeholder={'Search ' + roster}
          value={query} onChange={e => set(e.target.value)} /></label>
      </div>
      <ul>{filtered.map(person => <li key={person.id}>
        <div className="row"><Avatar person={person} size={45} /><div><strong>{nameOf(person)}{person.id === user?.id && ' (you)'}</strong>
          <small>@{person.username}</small></div></div>
        <span className={'badge ' + person.status}>{person.status}</span>
        {actions(person)}
      </li>)}</ul>
      {!filtered.length && <p className="empty">No {roster} found.</p>}
    </> : <p>Join this private group to see the list.</p>}
  </div>;
}
