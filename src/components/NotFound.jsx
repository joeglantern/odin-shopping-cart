import { Link } from 'react-router';
import styles from './Home.module.css';

const NotFound = () => (
  <main className={styles.lost}>
    <h1>Nothing on this shelf</h1>
    <p>That address is not part of the shop.</p>
    <Link className="btn blue" to="/">Go to the home page</Link>
  </main>
);

export default NotFound;
