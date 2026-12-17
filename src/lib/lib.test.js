import { describe, expect, it } from 'vitest';
import { addToCart, countItems, DAMAGED_KEY, loadCart, parseQty, putBack, removeLine, saveCart, setQty, STORAGE_KEY, totalCents } from './cart';
import { cleanProduct } from './products';
import { formatCents, toCents } from './money';

const shirt = { id: 2, title: 'Shirt', price: 2230, image: 'https://fakestoreapi.com/img/2.png' };
const jacket = { id: 3, title: 'Jacket', price: 5599, image: 'https://fakestoreapi.com/img/3.png' };

const memory = (seed = {}) => {
  const data = { ...seed };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
  };
};

describe('cart', () => {
  it('adds a new line, then adds to it', () => {
    const one = addToCart([], shirt, 2);
    const two = addToCart(one, shirt, 3);
    expect(two).toEqual([{ ...shirt, qty: 5 }]);
    expect(one[0].qty).toBe(2);
  });

  it('never goes past 99 of one thing', () => {
    expect(addToCart([{ ...shirt, qty: 98 }], shirt, 5)[0].qty).toBe(99);
    expect(setQty([{ ...shirt, qty: 5 }], 2, 500)[0].qty).toBe(99);
    expect(setQty([{ ...shirt, qty: 5 }], 2, 0)[0].qty).toBe(1);
  });

  it('counts and totals in cents', () => {
    const lines = [{ ...shirt, qty: 2 }, { ...jacket, qty: 1 }];
    expect(countItems(lines)).toBe(3);
    expect(totalCents(lines)).toBe(2230 * 2 + 5599);
    expect(formatCents(totalCents(lines))).toBe('$100.59');
  });

  it('keeps cents exact where floats would not', () => {
    expect(toCents(0.1) + toCents(0.2)).toBe(30);
    expect(toCents(22.3)).toBe(2230);
  });

  it('removes a line and puts it back where it was', () => {
    const lines = [{ ...shirt, qty: 1 }, { ...jacket, qty: 1 }];
    const gone = removeLine(lines, 2);
    expect(gone.map((l) => l.id)).toEqual([3]);
    expect(putBack(gone, lines[0], 0).map((l) => l.id)).toEqual([2, 3]);
    expect(putBack(lines, lines[0], 0)).toBe(lines);
  });

  it('reads only whole numbers from 1 to 99', () => {
    expect(parseQty(' 7 ')).toBe(7);
    expect(parseQty('99')).toBe(99);
    for (const bad of ['', '0', '100', '-1', '2.5', 'abc', '1e1', '٣']) expect(parseQty(bad)).toBeNull();
  });
});

describe('saved cart', () => {
  it('round-trips', () => {
    const s = memory();
    saveCart(s, [{ ...shirt, qty: 2 }]);
    expect(loadCart(s)).toEqual({ lines: [{ ...shirt, qty: 2 }], damaged: false });
  });

  it('starts empty and quiet when nothing was saved', () => {
    expect(loadCart(memory())).toEqual({ lines: [], damaged: false });
  });

  it('moves an unreadable copy aside instead of deleting it', () => {
    const s = memory({ [STORAGE_KEY]: '{not json' });
    expect(loadCart(s)).toEqual({ lines: [], damaged: true });
    expect(s.data[DAMAGED_KEY]).toBe('{not json');
    expect(s.data[STORAGE_KEY]).toBeUndefined();
  });

  it('refuses lines that could not have come from the shop', () => {
    const bad = { lines: [{ ...shirt, qty: 2, image: 'https://evil.example/x.png' }] };
    const s = memory({ [STORAGE_KEY]: JSON.stringify(bad) });
    expect(loadCart(s).damaged).toBe(true);
  });

  it('survives a browser that refuses storage', () => {
    const s = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(loadCart(s)).toEqual({ lines: [], damaged: false });
    expect(saveCart(s, [])).toBe(false);
  });
});

describe('cleanProduct', () => {
  const good = { id: 1, title: ' Backpack ', price: 109.95, image: 'https://fakestoreapi.com/img/1.png' };
  it('keeps a good product, price in cents', () => {
    expect(cleanProduct(good)).toEqual({ id: 1, title: 'Backpack', price: 10995, image: 'https://fakestoreapi.com/img/1.png' });
  });
  it.each([
    ['no id', { ...good, id: undefined }],
    ['text id', { ...good, id: '1' }],
    ['empty title', { ...good, title: '  ' }],
    ['text price', { ...good, price: '9.99' }],
    ['negative price', { ...good, price: -1 }],
    ['NaN price', { ...good, price: NaN }],
    ['http picture', { ...good, image: 'http://fakestoreapi.com/img/1.png' }],
    ['other host', { ...good, image: 'https://fakestoreapi.com.evil.example/1.png' }],
    ['script picture', { ...good, image: 'javascript:alert(1)' }],
    ['null', null],
  ])('drops %s', (_, raw) => {
    expect(cleanProduct(raw)).toBeNull();
  });
});
