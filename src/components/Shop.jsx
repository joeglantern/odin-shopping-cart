import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router';
import ProductCard from './ProductCard';
import { loadProducts } from '../lib/products';
import styles from './Shop.module.css';

export const SLOW_MS = 4000;
export const GIVE_UP_MS = 10000;

const Shop = () => {
  const cart = useOutletContext();
  const [state, setState] = useState({ stage: 'loading', products: [] });
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [said, setSaid] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;
    const slowTimer = setTimeout(() => setSlow(true), SLOW_MS);
    const giveUp = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, GIVE_UP_MS);
    loadProducts(controller.signal)
      .then((products) => setState({ stage: 'ready', products }))
      .catch(() => {
        if (!controller.signal.aborted || timedOut) setState({ stage: 'error', products: [] });
      })
      .finally(() => {
        clearTimeout(slowTimer);
        clearTimeout(giveUp);
        if (!controller.signal.aborted || timedOut) setSlow(false);
      });
    return () => {
      clearTimeout(slowTimer);
      clearTimeout(giveUp);
      controller.abort();
    };
  }, [attempt]);

  const retry = () => {
    setState({ stage: 'loading', products: [] });
    setAttempt((n) => n + 1);
  };

  const onAdd = useCallback(
    (product, qty) => {
      cart.add(product, qty);
      const after = cart.count + qty;
      setSaid(`${qty} × ${product.title} added. Cart: ${after} ${after === 1 ? 'item' : 'items'}.`);
    },
    [cart],
  );

  return (
    <>
      <h1 tabIndex={-1}>Shop</h1>
      <p className={styles.status} role="status">
        {state.stage === 'loading' && (slow ? 'Still loading. The Fake Store is slow today.' : 'Loading the shelves')}
        {state.stage === 'ready' && said}
      </p>
      {state.stage === 'error' && (
        <div className={styles.note} role="alert">
          <p>
            <b>The Fake Store did not answer.</b> Your cart is kept.
          </p>
          <button type="button" className="btn" onClick={retry}>Try again</button>
        </div>
      )}
      {state.stage === 'loading' && (
        <ul className={styles.grid} aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className={styles.ghost}>
              <div className={styles.ghostPic} />
              <div className={styles.bone} />
              <div className={`${styles.bone} ${styles.short}`} />
              <div className={`${styles.bone} ${styles.tall}`} />
            </li>
          ))}
        </ul>
      )}
      {state.stage === 'ready' && (
        <ul className={styles.grid}>
          {state.products.map((product) => (
            <li key={product.id}>
              <ProductCard
                product={product}
                inCart={cart.lines.find((l) => l.id === product.id)?.qty ?? 0}
                onAdd={onAdd}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

export default Shop;
