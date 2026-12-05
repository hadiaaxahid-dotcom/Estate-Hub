import { useEffect, useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import api from '../services/api';
import { getErrorMessage } from '../services/api';

const visibleNotificationTypes = new Set(['inquiry', 'response', 'property']);

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const unread = items.filter((item) => !item.isRead).length;

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    api.get('/notifications')
      .then(({ data }) => { if (active) setItems(data.filter((item) => visibleNotificationTypes.has(item.type))); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); });

    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || window.location.origin, {
      path: '/socket.io',
      auth: { token: localStorage.getItem('estatehub-token') },
      transports: ['websocket'],
    });
    socket.on('notification:new', (notification) => {
      if (!visibleNotificationTypes.has(notification.type)) return;
      setItems((current) => [notification, ...current.filter((item) => item._id !== notification._id)].slice(0, 50));
    });
    socket.on('connect_error', () => setError('Live updates are reconnecting.'));
    socket.on('connect', () => setError(''));

    return () => {
      active = false;
      socket.disconnect();
    };
  }, [user]);

  const markRead = async (item) => {
    if (!item.isRead) {
      try {
        await api.put(`/notifications/${item._id}/read`);
        setItems((current) => current.map((entry) => entry._id === item._id ? { ...entry, isRead: true } : entry));
      } catch (requestError) {
        setError(getErrorMessage(requestError));
        return;
      }
    }
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setItems((current) => current.map((item) => ({ ...item, isRead: true })));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  };

  if (!user) return null;
  return (
    <div className="notification-wrap">
      <button className={`icon-button ${open ? 'is-active' : ''}`} onClick={() => setOpen(!open)} aria-label="Notifications">
        <Bell size={19} />
        {unread > 0 && <span className="notification-count">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="notification-panel">
          <div className="notification-heading">
            <div><strong>Notifications</strong><span>{unread ? `${unread} new` : 'You’re all caught up'}</span></div>
            <button className="plain-icon" aria-label="Close notifications" onClick={() => setOpen(false)}><X size={17} /></button>
          </div>
          {error && <p className="inline-error">{error}</p>}
          {unread > 0 && <button className="mark-all" onClick={markAllRead}><CheckCheck size={15} /> Mark all as read</button>}
          <div className="notification-list">
            {items.length ? items.map((item) => (
              <button key={item._id} className={`notification-item ${item.isRead ? '' : 'unread'}`} onClick={() => markRead(item)}>
                <span className={`notification-dot ${item.type || 'system'}`} />
                <span><b>{item.title || 'EstateHub update'}</b><small>{item.message}</small><time>{new Date(item.createdAt).toLocaleString()}</time></span>
              </button>
            )) : <p className="empty-note">Nothing here yet. We’ll let you know when something happens.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
