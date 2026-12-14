import { useForm } from '@inertiajs/react';
import { useRef } from 'react';
import { TextField } from '../../components/Fields';
import { Plus, ArrowUpRight, Images, Layers, Mail } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { Button, SiteLink } from '../../components/Actions';

export default function Dashboard({ galleries, enquiries, unread, recent, adminUrl }) {
    const inbox = adminUrl + '/enquiries';
    const modal = useRef(null);
    const form = useForm({ title: '' });
    const photos = galleries.reduce((total, album) => total + album.count, 0);
    return <AdminLayout title="Dashboard">
        <div className="admin-heading">
            <div><small>Studio overview</small><h1>Dashboard</h1></div>
            <Button onClick={() => modal.current.showModal()}><Plus size={18} />New collection</Button>
        </div>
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
        <div className="admin-stats">
            <div><Layers />Collections<strong>{galleries.length}</strong></div>
            <div><Images />Photographs<strong>{photos}</strong></div>
            <SiteLink variant="plain" href={inbox}><Mail />Enquiries<strong>{enquiries}</strong></SiteLink>
        </div>
        <div className="admin-split">
            <section><h2>Portfolio collections</h2>
                {galleries.map(album => <SiteLink className="admin-row" href={album.url} key={album.title}>
                    <div className="admin-thumb">{album.thumbnail ? <img src={album.thumbnail} alt="" /> : <Images size={18} />}</div>
                    <div>{album.title}{!album.published && <small> · Draft</small>}</div>
                    <span>{album.count} {album.count === 1 ? 'photo' : 'photos'}</span><ArrowUpRight size={18} />
                </SiteLink>)}
            </section>
            <section className="recent-enquiries">
                <div><h2>Latest enquiries</h2>
                    <SiteLink href={inbox + '?folder=unread'}>{unread} unread</SiteLink>
                </div>
                {!recent.length && <p>Your inbox is empty.</p>}
                {recent.map(item => <SiteLink variant="plain" className="admin-row" key={item.id} href={inbox + '?view=' + item.id}>
                    <div>{!item.read_at && <i aria-label="Unread" />}{item.name}<p>{item.project_type || 'General enquiry'}</p></div>
                    <span>{new Date(item.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', timeZone: 'Asia/Kolkata' })}</span>
                </SiteLink>)}
            </section>
        </div>
    </AdminLayout>;
}
