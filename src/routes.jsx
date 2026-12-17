import Layout from './components/Layout';
import Home from './components/Home';
import Shop from './components/Shop';
import Cart from './components/Cart';
import NotFound from './components/NotFound';

const routes = [
  {
    path: '/',
    element: <Layout />,
    errorElement: <NotFound />,
    children: [
      { index: true, element: <Home /> },
      { path: 'shop', element: <Shop /> },
      { path: 'cart', element: <Cart /> },
    ],
  },
];

export default routes;
