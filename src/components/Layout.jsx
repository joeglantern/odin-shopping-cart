import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import Logo from './Logo';
import {
  addToCart,
  countItems,
  loadCart,
  putBack,
  removeLine,
  saveCart,
  setQty,
} from '../lib/cart';
import styles from './Layout.module.css';

const storage = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

const Layout = () => {
  const [{ lines: firstLines, damaged }] = useState(() => {
    const s = storage();
    return s ? loadCart(s) : { lines: [], damaged: false };
  });
  const [lines, setLines] = useState(firstLines);
  const [savedOk, setSavedOk] = useState(true);
  const { pathname } = useLocation();
  const main = useRef(null);
  const firstPage = useRef(true);

  useEffect(() => {
    const s = storage();
    setSavedOk(s ? saveCart(s, lines) : false);
  }, [lines]);

  // A route change says nothing to a screen reader, so focus the new heading.
  useEffect(() => {
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    main.current?.querySelector('h1')?.focus();
  }, [pathname]);

  const count = countItems(lines);
  const cart = {
    lines,
    count,
    add: (product, qty) => setLines((prev) => addToCart(prev, product, qty)),
    change: (id, qty) => setLines((prev) => setQty(prev, id, qty)),
    remove: (id) => setLines((prev) => removeLine(prev, id)),
    putBack: (line, index) => setLines((prev) => putBack(prev, line, index)),
  };
  const navClass = ({ isActive }) => (isActive ? `${styles.link} ${styles.on}` : styles.link);

  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#main">Skip to the page</a>
      <header className={styles.bar}>
        <Link to="/" className={styles.brand}>
          <Logo />
          <span className={styles.name}>The Till</span>
        </Link>
        <nav aria-label="Main">
          <ul className={styles.nav}>
            <li><NavLink to="/" end className={navClass}>Home</NavLink></li>
            <li><NavLink to="/shop" className={navClass}>Shop</NavLink></li>
            <li>
              <NavLink to="/cart" className={navClass}>
                Cart
                {count > 0 && (
                  <>
                    <span key={count} className={styles.stub} aria-hidden="true">{count}</span>
                    <span className="vh">, {count} {count === 1 ? 'item' : 'items'}</span>
                  </>
                )}
              </NavLink>
            </li>
          </ul>
        </nav>
      </header>
      {(damaged || !savedOk) && (
        <p className={styles.warn} role="alert">
          {damaged
            ? 'Your saved cart could not be read, so it starts empty. A copy was kept aside.'
            : 'This browser is not saving the cart, so it will empty when the page closes.'}
        </p>
      )}
      <main id="main" ref={main} className={styles.main}>
        <Outlet context={cart} />
      </main>
    </div>
  );
};

export default Layout;
