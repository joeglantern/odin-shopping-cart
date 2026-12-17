import { formatCents } from '../lib/money';
import { MAX_QTY, totalCents } from '../lib/cart';
import styles from './Receipt.module.css';

const today = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// The cart drawn as a till receipt. On the home page it is read-only.
const Receipt = ({ lines, count, readOnly = false, onChange, onRemove }) => (
  // The shadow sits on a wrapper: clip-path on the paper would cut it off.
  <div className={styles.paper}>
  <section className={styles.receipt} aria-label="Receipt">
    <div className={styles.head}>
      <b>THE TILL</b>
      <span>{today.format(new Date())}</span>
    </div>
    {lines.length === 0 ? (
      <p className={styles.blank}>Nothing on the receipt yet</p>
    ) : (
      <ul className={styles.lines}>
        {lines.map((line) => (
          <li key={line.id} className={styles.line}>
            <div className={styles.top}>
              <span className={styles.name}>{line.title}</span>
              <span>{formatCents(line.price * line.qty)}</span>
            </div>
            {readOnly ? (
              <span className={styles.each}>
                {line.qty} × {formatCents(line.price)}
              </span>
            ) : (
              <div className={styles.controls}>
                <button
                  type="button"
                  className="step"
                  aria-label={`One fewer ${line.title}`}
                  disabled={line.qty <= 1}
                  onClick={() => onChange(line.id, line.qty - 1)}
                >
                  −
                </button>
                <b aria-label={`${line.qty} of ${line.title}`}>{line.qty}</b>
                <button
                  type="button"
                  className="step"
                  aria-label={`One more ${line.title}`}
                  disabled={line.qty >= MAX_QTY}
                  onClick={() => onChange(line.id, line.qty + 1)}
                >
                  +
                </button>
                <span className={styles.each}>× {formatCents(line.price)}</span>
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`Remove ${line.title}`}
                  onClick={(event) => onRemove(line, event)}
                >
                  Remove
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    )}
    <div className={styles.total}>
      <span>TOTAL</span>
      <span data-testid="total">{formatCents(totalCents(lines))}</span>
    </div>
    <p className={styles.small}>
      {count} {count === 1 ? 'item' : 'items'} · no checkout here
    </p>
  </section>
  </div>
);

export default Receipt;
