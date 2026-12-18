import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CalendarDays, Check, ChevronRight, Compass, MapPin, Users, X } from 'lucide-react';
import { cost, date, time, count, nameOf, place, useAccount } from './state';

export function Status({ error }) {
  const { refresh } = useAccount();
  return <div className="empty wrap" role="status">
    <Compass size={36} /> <h2>{error || 'Loading…'}</h2>
    {error && <><button className="secondary" onClick={refresh}>Try again</button> <Link to="/">Go home</Link></>}
  </div>;
}
export function Field({ title, required, hint, as: Tag = 'input', ...props }) {
  return <label className="field"><span>{title}{required && <b aria-hidden="true"> *</b>}</span>
    <Tag required={required} {...props} />{hint && <small>{hint}</small>}</label>;
}
export function Dialog({ title, children, busy, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <div className="row spread"><h2 id="modal-title">{title}</h2>
      <button type="button" className="icon" aria-label="Close" disabled={busy} onClick={close}><X /></button>
    </div>{children}
  </dialog>;
}
export function Avatar({ person, size = 42 }) {
  const [failed, set] = useState(false);
  const initials = person.firstName[0] + person.lastName[0];
  return <span className={'avatar tone' + person.id % 6} style={{ width: size, height: size, fontSize: size * .34 }}
    title={nameOf(person)} aria-hidden="true">
    {person.avatar && !failed ? <img onError={() => set(true)} src={person.avatar} alt="" /> : initials}
  </span>;
}
export function Photo({ item, eager = false }) {
  const [failed, setFailed] = useState(null);
  return item.previewImage && failed !== item.previewImage
    ? <img className="photo" loading={eager ? 'eager' : 'lazy'} src={item.previewImage} onError={() => setFailed(item.previewImage)} alt="" />
    : <div className={'placeholder tone' + item.id % 6}>{item.startDate ? <CalendarDays /> : <Users />}</div>;
}
export function Back({ to, children }) {
  return <Link to={to} className="row back"><ArrowLeft size={17} />{children}</Link>;
}
export function More({ to, children }) {
  return <Link className="row more" to={to}>{children}<ChevronRight size={17} /></Link>;
}
export function Card({ item, event }) {
  const group = event ? item.Group : item;
  const joined = event ? item.attendance : item.role;
  return <Link to={`/${event ? 'events' : 'groups'}/${item.id}`} className="card">
    <div className="cover">
      <Photo item={item} />
      {event ? <span className="date-tile">{date(item.startDate, { month: 'short' })}
        <strong>{date(item.startDate, { day: 'numeric' })}</strong></span>
        : <span className="tag">{group.private ? 'Private' : 'Public'}</span>}
      {joined && <span className="joined"><Check size={14} />{joined}</span>}
    </div>
    <div className="card-info">
      <div className="row eyebrow">{event ? <><CalendarDays />{date(item.startDate)} · {time(item.startDate)}</>
        : <><MapPin />{place(item)}</>}</div>
      <h3>{item.name}<ArrowUpRight size={19} /></h3>
      <p>{event ? group.name : item.about}</p>
      <div className="row spread stats"><span className="row"><Users />
        {event ? item.numAttending + ' going' : count(item.numMembers, 'member')}</span>
        {event ? <strong>{cost(item.price)}</strong> : <span>{item.type}</span>}
      </div>
    </div>
  </Link>;
}
export function Cards({ items, event }) {
  return <div className="cards">{items.map(item => <Card item={item} event={event} key={item.id} />)}</div>;
}
