import { Link, useOutletContext } from 'react-router';
import Receipt from './Receipt';
import styles from './Home.module.css';

const Home = () => {
  const { lines, count } = useOutletContext();
  return (
    <div className={styles.home}>
      <div>
        <h1 tabIndex={-1}>Twenty things, one receipt</h1>
        <p className={styles.lede}>
          Clothes, jewellery and drives from the Fake Store API. Pick what you like and the
          receipt adds it up. Nothing is charged; there is no checkout.
        </p>
        <Link className="btn blue" to="/shop">Open the shop</Link>
      </div>
      <Receipt lines={lines} count={count} readOnly />
    </div>
  );
};

export default Home;
