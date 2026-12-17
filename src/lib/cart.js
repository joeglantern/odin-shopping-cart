export const MAX_QTY = 99;
export const STORAGE_KEY = 'till-cart-v1';
export const DAMAGED_KEY = 'till-cart-damaged';

// Pure functions: every change returns a new list and never touches the old one.
export const addToCart = (lines, product, qty) => {
  const found = lines.find((line) => line.id === product.id);
  if (!found) {
    const { id, title, price, image } = product;
    return [...lines, { id, title, price, image, qty: Math.min(qty, MAX_QTY) }];
  }
  return lines.map((line) =>
    line.id === product.id ? { ...line, qty: Math.min(line.qty + qty, MAX_QTY) } : line,
  );
};

export const setQty = (lines, id, qty) =>
  lines.map((line) =>
    line.id === id ? { ...line, qty: Math.max(1, Math.min(qty, MAX_QTY)) } : line,
  );

export const removeLine = (lines, id) => lines.filter((line) => line.id !== id);

export const putBack = (lines, line, index) => {
  if (lines.some((l) => l.id === line.id)) return lines;
  const next = [...lines];
  next.splice(Math.min(index, next.length), 0, line);
  return next;
};

export const countItems = (lines) => lines.reduce((sum, line) => sum + line.qty, 0);
export const totalCents = (lines) => lines.reduce((sum, line) => sum + line.qty * line.price, 0);

const validLine = (line) =>
  line &&
  Number.isInteger(line.id) &&
  typeof line.title === 'string' &&
  Number.isInteger(line.price) &&
  line.price >= 0 &&
  typeof line.image === 'string' &&
  line.image.startsWith('https://fakestoreapi.com/') &&
  Number.isInteger(line.qty) &&
  line.qty >= 1 &&
  line.qty <= MAX_QTY;

// Reads the saved cart. A copy that cannot be read is moved aside, never
// thrown away, and the caller is told so it can say so.
export const loadCart = (storage) => {
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { lines: [], damaged: false };
  }
  if (raw === null) return { lines: [], damaged: false };
  try {
    const data = JSON.parse(raw);
    if (Array.isArray(data?.lines) && data.lines.every(validLine)) {
      return { lines: data.lines, damaged: false };
    }
  } catch {
    // falls through to the damaged copy below
  }
  try {
    storage.setItem(DAMAGED_KEY, raw);
    storage.removeItem(STORAGE_KEY);
  } catch {
    // storage refused; the person is still told
  }
  return { lines: [], damaged: true };
};

export const saveCart = (storage, lines) => {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ lines }));
    return true;
  } catch {
    return false;
  }
};

// The quantity box: only whole numbers from 1 to 99 count.
export const parseQty = (text) => {
  const trimmed = String(text).trim();
  if (!/^\d{1,2}$/.test(trimmed)) return null;
  const n = Number(trimmed);
  return n >= 1 && n <= MAX_QTY ? n : null;
};
