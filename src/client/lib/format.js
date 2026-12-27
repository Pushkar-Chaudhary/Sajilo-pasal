import { useEffect } from 'react';

const amount = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
export const money = (value) => `Rs. ${amount.format(Number(value) || 0)}`;

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dayTime = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const formatDate = (value) => (value ? day.format(new Date(value)) : '');
export const formatDateTime = (value) => (value ? dayTime.format(new Date(value)) : '');

export const sentence = (value = '') => value.charAt(0).toUpperCase() + value.slice(1);
export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
export const shortId = (id = '') => `#${String(id).slice(-8).toUpperCase()}`;
export const paymentMethodName = (method) => (method === 'esewa' ? 'eSewa' : 'Cash on delivery');
export const formValues = (form) => Object.fromEntries(new FormData(form).entries());

export const originOf = (location) => [location?.district, location?.province].filter(Boolean).join(', ');
export const fullOriginOf = (location) => [location?.municipality, location?.district, location?.province].filter(Boolean).join(', ');

// Mirrors calculateShipping in the order controller; the server has the final say.
export const FREE_DELIVERY_FROM = 5000;
export const DELIVERY_FEE = 200;

export function groupBySeller(cart) {
  const groups = new Map();
  for (const row of cart) {
    const seller = row.product.seller;
    const id = String(seller?._id || seller);
    if (!groups.has(id)) groups.set(id, { id, name: seller?.name || 'Local seller', rows: [], subtotal: 0 });
    const group = groups.get(id);
    group.rows.push(row);
    group.subtotal += row.product.price * row.quantity;
  }
  return [...groups.values()].map((group) => {
    const delivery = group.subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
    return { ...group, delivery, total: group.subtotal + delivery };
  });
}

// Seven provinces as you would cross the country, west to east.
const WEST_TO_EAST = ['Sudurpashchim', 'Karnali', 'Lumbini', 'Gandaki', 'Bagmati', 'Madhesh', 'Koshi'];
export const westToEast = (provinces) => [...provinces].sort(
  (a, b) => (WEST_TO_EAST.indexOf(a) + 1 || 99) - (WEST_TO_EAST.indexOf(b) + 1 || 99)
);

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — Sajilo Pasal` : 'Sajilo Pasal — Good things from across Nepal';
  }, [title]);
}
