import { useEffect, useState } from 'react';
import { legacy_createStore as createStore, applyMiddleware } from 'redux';
import { thunk } from 'redux-thunk';
import { useDispatch, useSelector } from 'react-redux';

let token;
export async function api(path, method = 'GET', body, signal) {
  const response = await fetch('/api/' + path, {
    signal, method,
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || 'Could not reach GroupUp. Please try again.');
  if (data.csrfToken) token = data.csrfToken;
  return data;
}
const initial = { ready: false, user: null, demo: false, version: 0, modal: null };
export const store = createStore((state = initial, action) => {
  switch (action.type) {
    case 'session': return { ...state, ...action.payload, ready: true, modal: null, version: state.version + 1 };
    case 'dialog': return { ...state, modal: action.payload };
    case 'refresh': return { ...state, version: state.version + 1 };
    default: return state;
  }
}, applyMiddleware(thunk));

export const session = (path = 'session', method, data) => async dispatch => {
  const { user, demo } = await api(path, method, data);
  dispatch({ type: 'session', payload: demo === undefined ? { user } : { user, demo } });
};
export function useAccount() {
  const user = useSelector(state => state.user);
  const demo = useSelector(state => state.demo);
  const dispatch = useDispatch();
  const open = (name, props = {}) => dispatch({ type: 'dialog', payload: { name, ...props } });
  return {
    user, demo, open,
    gated: fn => user ? fn() : open('login'),
    close: () => dispatch({ type: 'dialog', payload: null }),
    refresh: () => dispatch({ type: 'refresh' }),
  };
}

export function useData(...paths) {
  const version = useSelector(state => state.version);
  const key = paths.join('|');
  const [result, set] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    Promise.all(key.split('|').map(path => api(path, 'GET', null, controller.signal)))
      .then(data => set({ key, data }))
      .catch(error => { if (!controller.signal.aborted) set({ key, error: error.message }); });
    return () => controller.abort();
  }, [key, version]);
  return result.key === key ? result : {};
}
export const canManage = role => ['organizer', 'co-host'].includes(role);
export const nameOf = person => person.firstName + ' ' + person.lastName;
export const place = item => item.type === 'Online' ? 'Online' : [item.city, item.state].join(', ');
export const count = (n, label) => `${n} ${label}${n === 1 ? '' : 's'}`;
export const cost = price => Number(price) ? '$' + Number(price).toLocaleString('en-US', { maximumFractionDigits: 2 }) : 'Free';
export function date(value, options = { month: 'short', day: 'numeric', weekday: 'short' }) {
  return new Date(value).toLocaleDateString('en-US', options);
}
export const time = value => new Date(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export function localDate(value) {
  const d = new Date(value);
  return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
