import { useState } from 'react';
import { send } from '../../lib/api.js';
import { formatDate, useDocumentTitle } from '../../lib/format.js';
import { useShop } from '../../lib/shop.jsx';
import { usePaged } from '../../lib/usePaged.js';
import { DataTable, Workspace } from '../../components/Workspace.jsx';
import { ConfirmButton, Loading, Message, Pager, Status } from '../../components/ui.jsx';

export default function AdminUsers() {
  const { user: me, notify } = useShop();
  const { data, page, setPage, loading, error, reload } = usePaged('/api/v1/admin/users');
  const [busy, setBusy] = useState('');
  useDocumentTitle('People');
  const update = async (person, values, message) => {
    setBusy(person._id);
    try {
      await send(`/api/v1/admin/users/${person._id}`, 'PATCH', values);
      notify(message);
      await reload();
    } catch (err) {
      notify(err.message, { tone: 'error' });
    } finally {
      setBusy('');
    }
  };
  return <Workspace area="admin" title="People">
    <Message>{error}</Message>
    {!data ? !error && <Loading label="Loading people" /> : <>
      <DataTable label="People on the platform" busy={loading} columns={['Name', 'Email', 'Joined', 'Role', 'Access', 'Actions']} rows={(data.users || []).map((person) => {
        const isMe = String(person._id) === String(me._id || me.id);
        const suspended = person.isActive === false;
        return {
          key: person._id,
          cells: [
            <strong>{person.name}{isMe && ' (you)'}</strong>,
            <span className="cell-break">{person.email}</span>,
            formatDate(person.createdAt),
            <select value={person.role} disabled={isMe || busy === person._id} aria-label={`Role for ${person.name}`} onChange={(event) => update(person, { role: event.target.value }, `${person.name} is now a ${event.target.value}.`)}><option value="buyer">Buyer</option><option value="seller">Seller</option><option value="admin">Admin</option></select>,
            <Status value={suspended ? 'Suspended' : 'Active'} />,
            isMe ? null : suspended ? <button type="button" className="btn btn-line btn-small" disabled={busy === person._id} onClick={() => update(person, { isActive: true }, `${person.name} can log in again.`)}>Restore</button>
              : <ConfirmButton confirmLabel="Yes, suspend" disabled={busy === person._id} onConfirm={() => update(person, { isActive: false }, `${person.name} is suspended.`)} aria-label={`Suspend ${person.name}`}>Suspend</ConfirmButton>
          ]
        };
      })} />
      <Pager page={page} pages={data.pages} onPage={setPage} label="User pages" />
    </>}
  </Workspace>;
}
