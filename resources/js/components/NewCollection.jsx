import { useForm } from '@inertiajs/react';
import { useRef } from 'react';
import { Plus } from 'lucide-react';
import { TextField } from './Fields';
import { Button } from './Actions';

export default function NewCollection({ adminUrl }) {
    const modal = useRef(null);
    const form = useForm({ title: '' });
    return <>
        <Button onClick={() => modal.current.showModal()}><Plus size={18} />New collection</Button>
        <dialog className="admin-panel" ref={modal} aria-label="New collection" onClose={() => form.resetAndClearErrors()}>
            <form onSubmit={event => { event.preventDefault(); form.post(adminUrl + '/galleries'); }}>
                <h2>New collection</h2>
                <TextField label="Collection name" name="title" value={form.data.title} required maxLength={60}
                    error={form.errors.title} onChange={event => form.setData('title', event.target.value)} />
                <div className="actions">
                    <Button variant="text" onClick={() => modal.current.close()}>Cancel</Button>
                    <Button type="submit" busy={form.processing}>Create draft</Button>
                </div>
            </form>
        </dialog>
    </>;
}
