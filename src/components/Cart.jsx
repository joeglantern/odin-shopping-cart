import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router';
import Receipt from './Receipt';
import styles from './Cart.module.css';

const Cart = () => {
  const cart = useOutletContext();
  const [removed, setRemoved] = useState(null);
  const undo = useRef(null);
  const wantFocus = useRef(false);

  useEffect(() => {
    if (removed && wantFocus.current) {
      undo.current?.focus();
      wantFocus.current = false;
    }
  }, [removed]);

  const remove = (line, event) => {
    const index = cart.lines.findIndex((l) => l.id === line.id);
    cart.remove(line.id);
    setRemoved({ line, index });
    // move focus only for keyboard presses; a click leaves no ring behind
    wantFocus.current = event?.detail === 0;
  };

  const restore = () => {
    cart.putBack(removed.line, removed.index);
    setRemoved(null);
  };

  return (
    <div className={styles.cart}>
      <Receipt
        lines={cart.lines}
        count={cart.count}
        onChange={(id, qty) => {
          cart.change(id, qty);
          setRemoved(null);
        }}
        onRemove={remove}
      />
      <div>
        <h1 tabIndex={-1}>Cart</h1>
        <p className={styles.status} role="status">
          {removed && (
            <>
              Removed {removed.line.title}.{' '}
              <button type="button" ref={undo} className={styles.undo} onClick={restore}>
                Put it back
              </button>
            </>
          )}
        </p>
        {cart.lines.length === 0 && !removed && (
          <>
            <p className={styles.lede}>Things you add in the shop print here.</p>
            <Link className="btn blue" to="/shop">Open the shop</Link>
          </>
        )}
        {cart.lines.length === 0 && removed && (
          <Link className="btn blue" to="/shop">Back to the shop</Link>
        )}
      </div>
    </div>
  );
};

export default Cart;
