import { NavLink } from 'react-router-dom';
import { useActiveTab } from '../lib/motion.js';
import '../styles/workspace.css';
import { Icon } from './Icon.jsx';

const AREAS = {
  seller: { name: 'Seller studio', links: [['/seller', 'Overview', 'grid'], ['/seller/products', 'Products', 'box'], ['/seller/orders', 'Orders', 'receipt'], ['/seller/payments', 'Seller payment account', 'wallet']] },
  admin: { name: 'Admin', links: [['/admin', 'Overview', 'grid'], ['/admin/orders', 'Orders', 'receipt'], ['/admin/catalog', 'Products', 'box'], ['/admin/categories', 'Categories', 'leaf'], ['/admin/users', 'People', 'user']] }
};

export function Workspace({ area, title, action, children }) {
  const { name, links } = AREAS[area];
  const nav = useActiveTab();
  return <div className="work">
    <div className="work-side"><p>{name}</p>
      <nav ref={nav} className="side-nav" aria-label={name}>{links.map(([to, label, icon]) => <NavLink key={to} to={to} end={to === `/${area}`}><Icon name={icon} size={20} />{label}</NavLink>)}</nav>
    </div>
    <div className="work-main"><div className="work-head"><h1>{title}</h1>{action}</div>{children}</div>
  </div>;
}

export function Stats({ items }) {
  return <dl className="stats">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

// Rows become labelled cards on small screens, so every column stays readable.
export function DataTable({ label, columns, rows, busy = false }) {
  return <div className={`table-wrap${busy ? ' is-stale' : ''}`} aria-busy={busy}>
    <table><caption className="sr-only">{label}</caption>
      <thead><tr>{columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map((row) => <tr key={row.key}>{row.cells.map((cell, index) => <td key={columns[index]} data-label={columns[index]}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}
