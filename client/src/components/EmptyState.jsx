import { House } from 'lucide-react';

export default function EmptyState({ title = 'Nothing to see here yet', message = 'Once there is activity, it will show up here.' }) {
  return <div className="empty-state"><span className="empty-icon"><House size={24} /></span><h3>{title}</h3><p>{message}</p></div>;
}
