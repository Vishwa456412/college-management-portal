import { HiOutlineInbox } from 'react-icons/hi';

export default function EmptyState({ title = 'No records found', description = 'Try adjusting your search or add a new record.' }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><HiOutlineInbox /></div>
      <h4>{title}</h4>
      <p>{description}</p>
    </div>
  );
}
