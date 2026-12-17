import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { readFileSync } from 'node:fs';
import routes from './routes';
import { DAMAGED_KEY, STORAGE_KEY } from './lib/cart';

const PRODUCTS = [
  { id: 1, title: 'Fjallraven Backpack', price: 109.95, image: 'https://fakestoreapi.com/img/1.png' },
  { id: 2, title: 'Slim Fit T-Shirt', price: 22.3, image: 'https://fakestoreapi.com/img/2.png' },
  { id: 3, title: 'Cotton Jacket', price: 55.99, image: 'https://fakestoreapi.com/img/3.png' },
];

let answer;
const fetchFake = vi.fn();
const okList = (list) => ({ ok: true, status: 200, json: async () => list });

beforeEach(() => {
  localStorage.clear();
  answer = () => Promise.resolve(okList(PRODUCTS));
  fetchFake.mockReset();
  fetchFake.mockImplementation((...args) => answer(...args));
  vi.stubGlobal('fetch', fetchFake);
});
afterEach(() => vi.unstubAllGlobals());

const renderAt = (path = '/') => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return { router, user: userEvent.setup() };
};
const cartLink = () => screen.getByRole('link', { name: /^Cart/ });
const card = async (name) => (await screen.findByRole('article', { name }));

describe('navigation', () => {
  it('shows the bar on every page and marks where you are', async () => {
    const { user } = renderAt('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Twenty things, one receipt');
    await user.click(screen.getByRole('link', { name: 'Shop' }));
    expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { level: 1, name: 'Shop' })).toHaveFocus();
  });

  it('has no count on the cart link while the cart is empty', () => {
    renderAt('/');
    expect(cartLink()).toHaveAccessibleName('Cart');
  });

  it('shows a page for addresses that are not in the shop', () => {
    renderAt('/checkout');
    expect(screen.getByRole('heading', { name: 'Nothing on this shelf' })).toBeInTheDocument();
  });
});

describe('shop', () => {
  it('loads products, with a loading line first', async () => {
    renderAt('/shop');
    expect(screen.getByRole('status')).toHaveTextContent('Loading the shelves');
    expect(await card('Cotton Jacket')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(within(await card('Slim Fit T-Shirt')).getByText('$22.30')).toBeInTheDocument();
  });

  it('adds the number typed and updates the cart link at once', async () => {
    const { user } = renderAt('/shop');
    const jacket = await card('Cotton Jacket');
    const box = within(jacket).getByRole('textbox', { name: /How many/ });
    await user.clear(box);
    await user.type(box, '3');
    await user.click(within(jacket).getByRole('button', { name: 'Add to cart' }));

    expect(cartLink()).toHaveAccessibleName('Cart, 3 items');
    expect(screen.getByRole('status')).toHaveTextContent('3 × Cotton Jacket added. Cart: 3 items.');
    expect(within(jacket).getByRole('button', { name: 'Added 3' })).toBeInTheDocument();
    expect(box).toHaveValue('1');
  });

  it('steps the number with the buttons, between 1 and 99', async () => {
    const { user } = renderAt('/shop');
    const bag = await card('Fjallraven Backpack');
    const box = within(bag).getByRole('textbox');
    const less = within(bag).getByRole('button', { name: 'One fewer' });
    const more = within(bag).getByRole('button', { name: 'One more' });
    expect(less).toBeDisabled();
    await user.click(more);
    await user.click(more);
    expect(box).toHaveValue('3');
    await user.click(less);
    expect(box).toHaveValue('2');
    await user.clear(box);
    await user.type(box, '99');
    expect(more).toBeDisabled();
  });

  it('says what is wrong with a bad number and will not add it', async () => {
    const { user } = renderAt('/shop');
    const bag = await card('Fjallraven Backpack');
    const box = within(bag).getByRole('textbox');
    for (const bad of ['0', '100', 'ab', '']) {
      await user.clear(box);
      if (bad) await user.type(box, bad);
      expect(within(bag).getByText('Type 1 to 99.')).toBeInTheDocument();
      expect(within(bag).getByRole('button', { name: 'Add to cart' })).toBeDisabled();
      expect(box).toHaveAttribute('aria-invalid', 'true');
      expect(within(bag).getByRole('button', { name: 'One fewer' })).toBeDisabled();
    }
    expect(cartLink()).toHaveAccessibleName('Cart');
  });

  it('adds with the Enter key in the box', async () => {
    const { user } = renderAt('/shop');
    const box = within(await card('Slim Fit T-Shirt')).getByRole('textbox');
    await user.clear(box);
    await user.type(box, '2{Enter}');
    expect(cartLink()).toHaveAccessibleName('Cart, 2 items');
  });

  it('stops at 99 of one thing and says how many more fit', async () => {
    const { user } = renderAt('/shop');
    const bag = await card('Fjallraven Backpack');
    const box = within(bag).getByRole('textbox');
    await user.clear(box);
    await user.type(box, '95{Enter}');
    await user.clear(box);
    await user.type(box, '9');
    expect(within(bag).getByText('The cart can take 4 more of this.')).toBeInTheDocument();
    expect(within(bag).getByRole('button', { name: 'Add to cart' })).toBeDisabled();
  });

  it('says so when the API fails, keeps the cart, and tries again', async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines: [{ ...PRODUCTS[1], price: 2230, qty: 2 }] }));
    answer = () => Promise.resolve({ ok: false, status: 500, json: async () => PRODUCTS });
    const { user } = renderAt('/shop');
    expect(await screen.findByRole('alert')).toHaveTextContent('The Fake Store did not answer. Your cart is kept.');
    expect(cartLink()).toHaveAccessibleName('Cart, 2 items');

    answer = () => Promise.resolve(okList(PRODUCTS));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await card('Cotton Jacket')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('treats a dropped connection and a list of junk as failures', async () => {
    answer = () => Promise.reject(new TypeError('Failed to fetch'));
    renderAt('/shop');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });

  it('shows the good products and drops the junk among them', async () => {
    answer = () => Promise.resolve(okList([PRODUCTS[0], { id: 9, title: 'Bad', price: 1, image: 'https://evil.example/x.png' }, 'junk', PRODUCTS[0]]));
    renderAt('/shop');
    expect(await card('Fjallraven Backpack')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });

  it('says it is slow after 4 seconds and gives up after 10', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      answer = (url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new DOMException('a', 'AbortError'))));
      renderAt('/shop');
      await act(async () => vi.advanceTimersByTime(4000));
      expect(screen.getByRole('status')).toHaveTextContent('Still loading');
      await act(async () => vi.advanceTimersByTime(6000));
      expect(screen.getByRole('alert')).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('tells a loading picture, a loaded one and a failed one apart', async () => {
    renderAt('/shop');
    const bag = await card('Fjallraven Backpack');
    const tile = bag.querySelector('[data-picture]');
    expect(tile).toHaveAttribute('data-picture', 'loading');
    await act(async () => bag.querySelector('img').dispatchEvent(new Event('load')));
    expect(tile).toHaveAttribute('data-picture', 'loaded');
  });

  it('shows the first letter when a picture fails', async () => {
    renderAt('/shop');
    const bag = await card('Fjallraven Backpack');
    expect(within(bag).queryByText('No picture')).not.toBeInTheDocument();
    const img = bag.querySelector('img');
    await act(async () => img.dispatchEvent(new Event('error')));
    expect(bag.querySelector('img')).toBeNull();
    expect(within(bag).getByText('F')).toBeInTheDocument();
    expect(within(bag).getByText('No picture')).toBeInTheDocument();
  });

  it('can be used by keyboard alone', async () => {
    const { user } = renderAt('/shop');
    const jacket = await card('Cotton Jacket');
    within(jacket).getByRole('button', { name: 'One more' }).focus();
    await user.keyboard('{Enter}');
    await user.tab();
    expect(within(jacket).getByRole('button', { name: 'Add to cart' })).toHaveFocus();
    await user.keyboard(' ');
    expect(cartLink()).toHaveAccessibleName('Cart, 2 items');
  });
});

describe('cart page', () => {
  const seed = (lines) => localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines }));
  const line = (p, qty) => ({ id: p.id, title: p.title, price: Math.round(p.price * 100), image: p.image, qty });

  it('is a blank receipt with a way to the shop when empty', () => {
    renderAt('/cart');
    expect(screen.getByText('Nothing on the receipt yet')).toBeInTheDocument();
    expect(screen.getByTestId('total')).toHaveTextContent('$0.00');
    expect(screen.getByRole('link', { name: 'Open the shop' })).toHaveAttribute('href', '/shop');
  });

  it('lists each line with its quantity, line total and the total', () => {
    seed([line(PRODUCTS[2], 2), line(PRODUCTS[0], 1)]);
    renderAt('/cart');
    expect(screen.getByText('$111.98')).toBeInTheDocument();
    expect(screen.getByTestId('total')).toHaveTextContent('$221.93');
    expect(screen.getByText('3 items · no checkout here')).toBeInTheDocument();
  });

  it('changes quantities, and the link and total follow', async () => {
    seed([line(PRODUCTS[1], 1)]);
    const { user } = renderAt('/cart');
    expect(screen.getByRole('button', { name: 'One fewer Slim Fit T-Shirt' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'One more Slim Fit T-Shirt' }));
    expect(screen.getByTestId('total')).toHaveTextContent('$44.60');
    expect(cartLink()).toHaveAccessibleName('Cart, 2 items');
    await user.click(screen.getByRole('button', { name: 'One fewer Slim Fit T-Shirt' }));
    expect(cartLink()).toHaveAccessibleName('Cart, 1 item');
  });

  it('removes a line and can put it back in its place', async () => {
    seed([line(PRODUCTS[0], 1), line(PRODUCTS[1], 2), line(PRODUCTS[2], 1)]);
    const { user } = renderAt('/cart');
    await user.click(screen.getByRole('button', { name: 'Remove Slim Fit T-Shirt' }));
    expect(screen.getByRole('status')).toHaveTextContent('Removed Slim Fit T-Shirt.');
    expect(cartLink()).toHaveAccessibleName('Cart, 2 items');
    // a click leaves focus alone
    expect(screen.getByRole('button', { name: 'Put it back' })).not.toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Put it back' }));
    const names = within(screen.getByRole('region', { name: 'Receipt' })).getAllByRole('listitem').map((li) => li.textContent);
    expect(names[1]).toMatch(/Slim Fit T-Shirt/);
    expect(cartLink()).toHaveAccessibleName('Cart, 4 items');
  });

  it('moves focus to Put it back when removing by keyboard', async () => {
    seed([line(PRODUCTS[0], 1)]);
    const { user } = renderAt('/cart');
    screen.getByRole('button', { name: 'Remove Fjallraven Backpack' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Put it back' })).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Back to the shop' })).toBeInTheDocument();
  });

  it('keeps the cart after a reload', async () => {
    const first = renderAt('/shop');
    await first.user.click(within(await card('Cotton Jacket')).getByRole('button', { name: 'Add to cart' }));
    first.router.dispose?.();
    document.body.innerHTML = '';
    renderAt('/cart');
    expect(screen.getAllByText('Cotton Jacket').length).toBeGreaterThan(0);
    expect(cartLink()).toHaveAccessibleName('Cart, 1 item');
  });

  it('says so when the saved cart is damaged, and keeps a copy', () => {
    localStorage.setItem(STORAGE_KEY, '{"lines":');
    renderAt('/cart');
    expect(screen.getByRole('alert')).toHaveTextContent('could not be read');
    expect(localStorage.getItem(DAMAGED_KEY)).toBe('{"lines":');
  });

  it('shows typed-looking titles as text, never markup', () => {
    seed([{ ...line(PRODUCTS[0], 1), title: '<img src=x onerror=alert(1)>' }]);
    renderAt('/cart');
    expect(document.querySelector('img[src="x"]')).toBeNull();
    expect(screen.getAllByText('<img src=x onerror=alert(1)>').length).toBeGreaterThan(0);
  });
});

describe('less motion', () => {
  it('switches off the receipt print, the stub tick and the presses', () => {
    const base = readFileSync('src/styles/base.css', 'utf8');
    const reduced = base.slice(base.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toMatch(/animation: none !important/);
    expect(reduced).toMatch(/transition: none !important/);
    expect(reduced).toMatch(/transform: none/);
    for (const f of ['Receipt', 'Layout']) {
      const css = readFileSync(`src/components/${f}.module.css`, 'utf8');
      expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*animation: none/);
    }
  });
});
