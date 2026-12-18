import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, NavLink, useLocation } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { ChevronDown, Plus } from 'lucide-react';
import '@fontsource-variable/manrope/index.css';
import { session, store, useAccount } from './state';
import { Status, Avatar } from './ui';
import { Home, Explore } from './Explore';
import { Detail, People } from './Detail';
import Modals from './Modals';
import './styles.css';
import './responsive.css';

function Logo() {
  return <Link to="/" aria-label="GroupUp home" className="logo"><img src="/mark.svg" width="40" height="40" alt="" />Group<span>Up</span></Link>;
}
function Header() {
  const { user, open, gated } = useAccount();
  const dispatch = useDispatch();
  const [error, setError] = useState('');
  return <header><div className="wrap row">
    <Logo />
    <nav className="row" aria-label="Main">
      <NavLink to="/events">Events</NavLink>
      <NavLink to="/groups">Groups</NavLink>
    </nav>
    <div className="actions row">
      <button className="new" onClick={() => gated(() => open('group'))}><Plus size={17} />Start a group</button>
      {user ? <details className="account" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}>
        <summary><Avatar size={36} person={user} />{user.firstName}<ChevronDown size={16} /></summary>
        <div className="menu">
          <Link to="/groups?mine=1">My groups</Link><Link to="/events?mine=1">My events</Link>
          <button onClick={() => dispatch(session('session', 'DELETE')).catch(err => setError(err.message))}>Log out</button>
          {error && <p role="alert">{error}</p>}
        </div>
      </details> : <>
        <button onClick={() => open('login')}>Log in</button>
        <button className="primary" onClick={() => open('signup')}>Sign up</button>
      </>}
    </div>
  </div></header>;
}
function App() {
  const { pathname, search } = useLocation();
  const ready = useSelector(state => state.ready);
  const [error, setError] = useState('');
  const dispatch = useDispatch();
  useEffect(() => { dispatch(session()).catch(err => setError(err.message)); }, [dispatch]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  if (!ready) return error ? <div className="empty"><p>{error}</p><button onClick={() => location.reload()}>Reload</button></div> : <Status />;
  return <>
    <Header key={pathname + search} />
    <main><Routes>
      <Route path="/" element={<Home />} />
      {['events', 'groups'].map(kind => <Route key={kind} path={kind}>
        <Route index element={<Explore key={kind} kind={kind} />} />
        <Route path=":id" element={<Detail key={pathname} kind={kind} />} />
        <Route path={kind === 'groups' ? ':id/members' : ':id/attendees'} element={<People key={pathname} kind={kind} />} />
      </Route>)}
      <Route path="*" element={<Status error="We couldn’t find that page." />} />
    </Routes></main>
    <footer><div className="wrap row spread"><Logo />
      <span>Built by Wasiq Rashid</span>
      <div className="row"><a href="https://github.com/FatalBanana1/groupup-project-WR">GitHub</a>
        <a href="https://www.linkedin.com/in/wasiq-rashid-fsd/">LinkedIn</a></div>
    </div></footer>
    <Modals />
  </>;
}

createRoot(document.getElementById('root')).render(<Provider store={store}><BrowserRouter><App /></BrowserRouter></Provider>);
