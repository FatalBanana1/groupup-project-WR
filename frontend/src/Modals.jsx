import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { api, session, localDate, useAccount } from './state';
import { Dialog, Field } from './ui';

const labels = {
  signup: ['Create your account', 'Sign up'], login: ['Welcome back', 'Log in'],
  photo: ['Add a photo', 'Add photo'],
};
const demos = [['Organizer', 'heisenberg', 'password'], ['Member', 'kramer', 'password2'], ['Visitor', 'thebaby', 'password4']];

function Credentials({ signup }) {
  return signup ? <>
    <div className="split">
      <Field title="First name" name="firstName" autoComplete="given-name" maxLength={30} required />
      <Field title="Last name" name="lastName" autoComplete="family-name" maxLength={30} required />
    </div>
    <Field title="Email" name="email" type="email" autoComplete="email" required />
    <Field title="Username" name="username" autoComplete="username" pattern="[a-zA-Z0-9_.\-]{4,30}"
      hint="Use 4–30 letters, numbers, periods, underscores or hyphens." required />
    <Field title="Password" name="password" type="password" autoComplete="new-password" minLength={8} required />
    <Field title="Confirm password" name="confirm" type="password" autoComplete="new-password" minLength={8} required />
  </> : <>
    <Field title="Username or email" name="credential" autoComplete="username" required />
    <Field title="Password" name="password" type="password" autoComplete="current-password" required />
  </>;
}
function LocationFields({ place }) {
  return <div className="split">
    <Field title="City" name="city" defaultValue={place?.city} maxLength={90} required />
    <Field title="State" name="state" defaultValue={place?.state} placeholder="NY" pattern="[a-zA-Z]{2}" maxLength={2} required />
  </div>;
}
function Editor({ item, group, event }) {
  const [type, set] = useState(item?.type || group?.type || 'In person');
  const image = (event ? item?.EventImages : item?.GroupImages)?.find(img => img.preview)?.url;
  return <>
    {event && <strong>{group.name}</strong>}
    <Field title={event ? 'Event name' : 'Group name'} name="name" minLength={2} maxLength={event ? 100 : 60} defaultValue={item?.name} required />
    <Field title={event ? 'Description' : 'About the group'} as="textarea" name={event ? 'description' : 'about'} required
      rows={4} defaultValue={item?.description || item?.about} minLength={event ? 10 : 50} maxLength={1000}
      hint={event ? 'At least 10 characters.' : 'At least 50 characters.'} />
    <Field title="Format" as="select" name="type" required value={type} onChange={e => set(e.target.value)}>
      <option>In person</option><option>Online</option>
    </Field>
    {event ? <>
      <div className="split">
        {['startDate', 'endDate'].map(key => <Field key={key} title={key === 'startDate' ? 'Starts' : 'Ends'} type="datetime-local"
          name={key} defaultValue={item && localDate(item[key])} required />)}
      </div>
      {type === 'In person' && <>
        <Field title="Venue address" name="address" defaultValue={item?.type === 'In person' ? item.Venue.address : ''} required />
        <LocationFields place={item?.Venue || group} />
      </>}
      <div className="split">
        <Field title="Capacity" type="number" min="1" max="100000" name="capacity" defaultValue={item?.capacity ?? 20} required />
        <Field title="Price (USD)" type="number" min="0" step="0.01" max="100000" name="price" defaultValue={item?.price ?? 0} required />
      </div>
    </> : <>
      <LocationFields place={item} />
      <Field title="Visibility" as="select" name="private" required defaultValue={String(item?.private ?? false)}>
        <option value="false">Public · Anyone can join</option>
        <option value="true">Private · Approve requests</option>
      </Field>
    </>}
    <Field title="Cover image URL" type="url" name="previewImage" placeholder="https://" maxLength={255}
      defaultValue={image?.startsWith('https://') ? image : ''} hint={image?.startsWith('/') ? 'Leave blank to keep the demo photo.' : undefined} />
  </>;
}

function Form({ modal: { name, item, group, title, detail, target, body, redirect, method = 'DELETE' } }) {
  const { close, refresh, open, demo } = useAccount();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const login = name === 'login';
  const auth = login || name === 'signup';
  const event = name === 'event';
  const confirmation = name === 'confirm';
  const [heading, button] = labels[name] || (confirmation ? [title + '?', title] :
    [(item ? 'Edit ' : 'Create ') + name, item ? 'Save changes' : 'Create ' + name]);
  async function send(values) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (auth) {
        if (!login && values.password !== values.confirm) throw Error('Passwords must match.');
        delete values.confirm;
        await dispatch(session(login ? 'session' : 'users', 'POST', values));
        return;
      }
      if (confirmation || name === 'photo') {
        await api(target, confirmation ? method : 'POST', confirmation ? body : values);
        if (redirect) navigate(redirect);
      } else {
        if (event) {
          values.startDate = new Date(values.startDate).toISOString();
          values.endDate = new Date(values.endDate).toISOString();
          if (values.type === 'In person') {
            values.venue = { address: values.address, city: values.city, state: values.state };
          }
        } else values.private = values.private === 'true';
        if (!values.previewImage && item?.previewImage?.startsWith('/')) delete values.previewImage;
        const path = item ? name + 's/' + item.id : event ? 'groups/' + group.id + '/events' : 'groups';
        const saved = await api(path, item ? 'PUT' : 'POST', values);
        navigate('/' + name + 's/' + saved.id);
      }
      refresh();
      close();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return <Dialog title={heading} busy={busy} close={close}>
    <form onSubmit={e => { e.preventDefault(); send(Object.fromEntries(new FormData(e.currentTarget))); }}>
      {auth ? <Credentials signup={!login} /> : confirmation ? <p>{detail}</p> :
        name === 'photo' ? <Field title="Image URL" type="url" placeholder="https://" name="url" maxLength={255} required /> :
        <Editor item={item} group={group} event={event} />}
      {error && <p role="alert">{error}</p>}
      <div className="row submit">
        {!auth && <button className="secondary" type="button" disabled={busy} onClick={close}>Cancel</button>}
        <button disabled={busy} className="primary">{busy ? 'Working…' : button}</button>
      </div>
    </form>
    {auth && <button className="text-link switch" disabled={busy} onClick={() => open(login ? 'signup' : 'login')}>
      {login ? 'New to GroupUp? Sign up' : 'Already a member? Log in'}
    </button>}
    {demo && login && <div className="demos"><strong>Try a demo account</strong><div className="row">
      {demos.map(([label, credential, password]) => <button className="secondary" key={label}
        disabled={busy} onClick={() => send({ credential, password })}>{label}</button>)}
    </div></div>}
  </Dialog>;
}

export default function Modals() {
  const modal = useSelector(state => state.modal);
  return modal ? <Form modal={modal} key={modal.name} /> : null;
}
