export default function CartNotices({ restoreNotice, persistenceWarning }) {
  return (
    <div className="cart-notices">
      <p className={restoreNotice ? 'card' : undefined} role="status">{restoreNotice}</p>
      {persistenceWarning && <p className="card cart-warning" role="alert">{persistenceWarning}</p>}
    </div>
  );
}
