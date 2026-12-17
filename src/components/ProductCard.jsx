import { useEffect, useId, useState } from 'react';
import { formatCents } from '../lib/money';
import { MAX_QTY, parseQty } from '../lib/cart';
import Logo from './Logo';
import styles from './ProductCard.module.css';

const ProductCard = ({ product, inCart, onAdd }) => {
  const [text, setText] = useState('1');
  const [added, setAdded] = useState(0);
  const [pic, setPic] = useState('loading');
  const id = useId();
  const qty = parseQty(text);
  const room = MAX_QTY - inCart;

  useEffect(() => {
    if (!added) return undefined;
    const t = setTimeout(() => setAdded(0), 2000);
    return () => clearTimeout(t);
  }, [added]);

  let problem = '';
  if (qty === null) problem = 'Type 1 to 99.';
  else if (room <= 0) problem = 'The cart already holds 99 of this.';
  else if (qty > room) problem = `The cart can take ${room} more of this.`;

  const step = (by) => {
    const from = qty ?? 1;
    setText(String(Math.max(1, Math.min(MAX_QTY, from + by))));
    setAdded(0);
  };

  const add = () => {
    if (problem) return;
    onAdd(product, qty);
    setAdded(qty);
    setText('1');
  };

  return (
    <article className={styles.card} aria-labelledby={`${id}-t`}>
      <div className={`${styles.pic} ${styles[pic]}`} data-picture={pic}>
        {pic === 'failed' ? (
          <span className={styles.letter} aria-hidden="true">{product.title[0]}</span>
        ) : (
          <img
            src={product.image}
            alt=""
            loading="lazy"
            decoding="async"
            width="240"
            height="240"
            onLoad={() => setPic('loaded')}
            onError={() => setPic('failed')}
          />
        )}
        {pic === 'failed' && <span className={styles.nopic}>No picture</span>}
        {pic === 'loading' && (
          <span className={styles.waiting} aria-hidden="true">
            <Logo />
          </span>
        )}
      </div>
      <h2 id={`${id}-t`} className={styles.title}>{product.title}</h2>
      <span className={styles.price}>{formatCents(product.price)}</span>
      <div className={styles.row}>
        <button type="button" className="step" aria-label="One fewer" onClick={() => step(-1)} disabled={qty === null || qty <= 1}>
          −
        </button>
        <label className="vh" htmlFor={`${id}-q`}>How many {product.title}</label>
        <input
          id={`${id}-q`}
          className={styles.qty}
          inputMode="numeric"
          autoComplete="off"
          maxLength={3}
          value={text}
          aria-invalid={problem && qty === null ? true : undefined}
          aria-describedby={problem ? `${id}-p` : undefined}
          onChange={(event) => {
            setText(event.target.value);
            setAdded(0);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') add();
          }}
        />
        <button type="button" className="step" aria-label="One more" onClick={() => step(1)} disabled={qty !== null && qty >= Math.min(MAX_QTY, Math.max(room, 1))}>
          +
        </button>
      </div>
      <p id={`${id}-p`} className={styles.problem} aria-live="polite">{problem}</p>
      <button
        type="button"
        className={added ? `${styles.add} ${styles.done}` : styles.add}
        disabled={Boolean(problem)}
        onClick={add}
      >
        {added ? `Added ${added}` : 'Add to cart'}
      </button>
    </article>
  );
};

export default ProductCard;
