import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CalendarDays, Users, Search, MapPin, ArrowRight, Compass, Plus } from 'lucide-react';
import { useAccount, useData } from './state';
import { Cards, More, Status } from './ui';

export function Home() {
  const { data, error } = useData('events', 'groups');
  const { open, user, demo } = useAccount();
  const navigate = useNavigate();
  const upcoming = data?.[0].Events.filter(item => Date.parse(item.startDate) > Date.now()) || [];
  const search = event => {
    event.preventDefault();
    const { q, city } = Object.fromEntries(new FormData(event.currentTarget));
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (city.trim()) params.set('city', city.trim());
    navigate('/groups?' + params);
  };
  return <>
    <section className="hero">
      <div className="wrap">
        <div className="intro">
          <h1>Find your people.<br /><em>Try something new.</em></h1>
          <p>Join local groups, discover events and turn shared interests into real friendships.</p>
          <form className="hero-search row" onSubmit={search}>
            <label><Search /><input type="search" aria-label="Search groups" name="q" placeholder="Search by interest" /></label>
            <label><MapPin /><input aria-label="City" name="city" placeholder="City" /></label>
            <button className="primary">Find groups<ArrowRight size={17} /></button>
          </form>
          {demo && !user && <button className="text-link" onClick={() => open('login')}>Try a demo account <ArrowRight size={16} /></button>}
        </div>
        <img className="hero-art" src="/images/splash-transp-ppl-1.png" alt="" />
      </div>
    </section>
    {!data ? <Status error={error} /> : <div className="wrap home">
      <section><div className="row spread section-title"><h2>Upcoming events</h2><More to="/events">All events</More></div>
        {upcoming.length ? <Cards items={upcoming.slice(0, 3)} event /> : <p>No upcoming events yet. <Link to="/groups">Find a group</Link></p>}
      </section>
      <section><div className="row spread section-title"><h2>Groups to explore</h2><More to="/groups">All groups</More></div>
        <Cards items={data[1].Groups.slice(0, 3)} />
      </section>
    </div>}
  </>;
}

export function Explore({ kind }) {
  const event = kind === 'events';
  const { data, error } = useData(kind);
  const [params, update] = useSearchParams();
  const { user, open, gated } = useAccount();
  const search = params.get('q') || params.get('name') || '';
  const city = params.get('city') || '';
  const format = params.get('format') || '';
  const when = params.get('when') || '';
  const mine = !!user && params.has('mine');
  function set(key, value) {
    const next = new URLSearchParams(params);
    if (key === 'q') next.delete('name');
    if (value) next.set(key, value);
    else next.delete(key);
    update(next, { replace: true });
  }
  if (!data) return <Status error={error} />;
  const now = new Date();
  const upcoming = new Date(now);
  upcoming.setDate(upcoming.getDate() + 7);
  const results = data[0][event ? 'Events' : 'Groups'].filter(item => {
    const group = event ? item.Group : item;
    const place = event && item.type !== 'Online' ? item.Venue : group;
    if (format && format !== item.type) return false;
    if (mine && !(event ? item.attendance || group.organizerId === user.id : item.role)) return false;
    if (event) {
      const date = new Date(item.startDate);
      if (when === 'past' ? date > now : date <= now) return false;
      if (when === 'week' && date > upcoming) return false;
      if (when === 'weekend' && ![0, 6].includes(date.getDay())) return false;
    }
    const location = place.city + ', ' + place.state;
    const haystack = [group.name, item.name, location, group.about, item.description].join(' ').toLowerCase();
    return location.toLowerCase().includes(city.toLowerCase().trim()) &&
      search.toLowerCase().trim().split(/\s+/).every(word => haystack.includes(word));
  });
  if (when === 'past') results.reverse();
  const switchParams = new URLSearchParams(params);
  switchParams.delete('when');
  return <div className="wrap listing">
    <div className="row spread">
      <h1>{mine ? 'My' : 'Explore'} {kind}</h1>
      {!event && <button className="secondary create" onClick={() => gated(() => open('group'))}><Plus size={17} />Start a group</button>}
    </div>
    <div className="tabs row" aria-label="Browse listings">
      <Link className={event ? 'active' : ''} to={'/events?' + switchParams}><CalendarDays />Events</Link>
      <Link className={!event ? 'active' : ''} to={'/groups?' + switchParams}><Users />Groups</Link>
    </div>
    <div className="filters row">
      <label className="search"><Search /><input type="search" aria-label={'Search ' + kind}
        placeholder={'Search ' + kind + ' by name or interest'} value={search} onChange={e => set('q', e.target.value)} /></label>
      <label className="search city"><MapPin /><input type="search" aria-label="City" placeholder="Any city"
        value={city} onChange={e => set('city', e.target.value)} /></label>
      {event && <select aria-label="Date" value={when} onChange={e => set('when', e.target.value)}>
        <option value="">Upcoming</option><option value="week">Next 7 days</option>
        <option value="weekend">Weekends</option><option value="past">Past events</option>
      </select>}
      <select aria-label="Format" value={format} onChange={e => set('format', e.target.value)}>
        <option value="">All formats</option><option>In person</option><option>Online</option>
      </select>
      {user && <button aria-pressed={mine} className={'secondary' + (mine ? ' selected' : '')}
        onClick={() => set('mine', mine ? '' : '1')}>My {kind}</button>}
    </div>
    {results.length ? <Cards items={results} event={event} /> : <div className="empty">
      <Compass /><h2>No matching {kind}</h2><button className="secondary" onClick={() => update({})}>Clear filters</button>
    </div>}
  </div>;
}
