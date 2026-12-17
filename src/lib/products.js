import { toCents } from './money';

export const PRODUCTS_URL = 'https://fakestoreapi.com/products';
const IMAGE_HOST = 'fakestoreapi.com';

// Keep only products we can show safely: a whole-number id, a title, a real
// price and a picture from the API's own host. Anything else is dropped.
export const cleanProduct = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const { id, title, price, image } = raw;
  if (!Number.isInteger(id) || id < 1) return null;
  if (typeof title !== 'string' || !title.trim()) return null;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0 || price > 100000) return null;
  let url;
  try {
    url = new URL(image);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' || url.hostname !== IMAGE_HOST) return null;
  return { id, title: title.trim().slice(0, 140), price: toCents(price), image: url.href };
};

export class ShopError extends Error {}

export async function loadProducts(signal) {
  let response;
  try {
    response = await fetch(PRODUCTS_URL, { signal });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ShopError('offline');
  }
  if (!response.ok) throw new ShopError(`status ${response.status}`);
  let list;
  try {
    list = await response.json();
  } catch {
    throw new ShopError('not json');
  }
  if (!Array.isArray(list)) throw new ShopError('not a list');
  const seen = new Set();
  const products = [];
  for (const raw of list) {
    const product = cleanProduct(raw);
    if (product && !seen.has(product.id)) {
      seen.add(product.id);
      products.push(product);
    }
  }
  if (products.length === 0) throw new ShopError('nothing usable');
  return products;
}
