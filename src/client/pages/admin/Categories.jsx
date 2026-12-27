import { useEffect, useState } from 'react';
import { request, send } from '../../lib/api.js';
import { sentence, useDocumentTitle } from '../../lib/format.js';
import { useShop } from '../../lib/shop.jsx';
import { Icon, categoryIcon } from '../../components/Icon.jsx';
import { DataTable, Workspace } from '../../components/Workspace.jsx';
import { EmptyState, Field, Loading, Message, Status } from '../../components/ui.jsx';

export default function AdminCategories() {
  const { notify } = useShop();
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState('');
  useDocumentTitle('Categories');
  const load = () => request('/api/v1/admin/categories').then((data) => setCategories(data.categories || []));
  useEffect(() => { load().catch((err) => setError(err.message)); }, []);
  const add = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = new FormData(form).get('name');
    try {
      await send('/api/v1/admin/categories', 'POST', { name });
      form.reset();
      setError('');
      notify(`${name} is added.`);
      await load();
    } catch (err) { setError(err.message); }
  };
  const setVisible = async (category, isActive) => {
    try {
      await send(`/api/v1/admin/categories/${category._id}`, 'PATCH', { isActive });
      await load();
    } catch (err) { notify(err.message, { tone: 'error' }); }
  };
  return <Workspace area="admin" title="Categories">
    <form className="inline-form" onSubmit={add}><Field label="New category" name="name" required maxLength="80" /><button className="btn btn-main">Add category</button></form>
    <Message>{error}</Message>
    {!categories ? !error && <Loading label="Loading categories" /> : categories.length ? <DataTable label="Categories" columns={['Category', 'Status', 'Actions']} rows={categories.map((category) => ({
      key: category._id,
      cells: [
        <span className="cell-product"><Icon name={categoryIcon(category.name)} /><strong>{sentence(category.name)}</strong></span>,
        <Status value={category.isActive ? 'Active' : 'Hidden'} />,
        <button type="button" className="btn btn-line btn-small" onClick={() => setVisible(category, !category.isActive)} aria-label={`${category.isActive ? 'Hide' : 'Activate'} ${category.name}`}>{category.isActive ? 'Hide' : 'Activate'}</button>
      ]
    }))} /> : <EmptyState icon="leaf" title="No categories yet">Add the first one above. Sellers choose from this list.</EmptyState>}
  </Workspace>;
}
