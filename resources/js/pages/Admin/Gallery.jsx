import { router, useForm } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import AdminLayout from '../../components/AdminLayout';
import { Button, IconButton, SiteLink } from '../../components/Actions';
import { TextField } from '../../components/Fields';
import PhotoUpload from '../../components/PhotoUpload';

function Photo({ item, index, last, url }) {
    const [caption, setCaption] = useState(item.caption);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    function change(action) {
        if (action === 'remove' && !window.confirm('Remove this photo from the collection?')) return;
        setSaving(true);
        setError('');
        router.patch(url + '/' + item.id, action === 'caption' ? { action, caption } : { action }, {
            preserveScroll: true,
            onSuccess: () => { if (action === 'caption') setCaption(caption.trim()); },
            onError: errors => setError(Object.values(errors)[0]),
            onFinish: () => setSaving(false),
        });
    }
    const tools = [
        ['earlier', 'Move earlier', ArrowLeft, index === 0],
        ['later', 'Move later', ArrowRight, last],
        ['cover', 'Make cover', Star, index === 0],
        ['remove', 'Remove photo', Trash2, false],
    ];
    return <article className="admin-panel">
        <img src={item.preview} alt={item.caption} loading="lazy" />
        <div className="admin-tools">
            <form onSubmit={event => { event.preventDefault(); change('caption'); }}>
                <input className="control" aria-label="Photo caption" value={caption} required maxLength={180}
                    onChange={event => setCaption(event.target.value)} />
                <IconButton label="Save caption" title="Save caption" type="submit" disabled={saving || caption === item.caption}><Check /></IconButton>
            </form>
            {error && <p role="alert">{error}</p>}
            <div className="actions">
                <small>{index === 0 ? 'Cover' : String(index + 1).padStart(2, '0')}</small>
                {tools.map(([action, label, Icon, disabled]) =>
                    <IconButton key={action} title={label} label={label} disabled={saving || disabled} onClick={() => change(action)}>
                        <Icon />
                    </IconButton>)}
            </div>
        </div>
    </article>;
}

export default function Gallery({ adminUrl, gallery, photos, publicUrl }) {
    const [deleteError, setDeleteError] = useState('');
    const url = adminUrl + '/galleries/' + gallery.id;
    const form = useForm({ title: gallery.title, published: gallery.published,
        introduction: gallery.introduction ?? '', mobile_introduction: gallery.mobile_introduction ?? '' });
    function save(event) {
        event.preventDefault();
        form.patch(url, { preserveScroll: true, onSuccess: () => form.setData('title', form.data.title.trim()) });
    }
    function remove() {
        if (window.confirm('Delete “' + gallery.title + '” and all its uploaded photos? This cannot be undone.')) {
            router.delete(url, { onError: errors => setDeleteError(errors.gallery), preserveScroll: true });
        }
    }
    return <AdminLayout title={gallery.title}>
        <div className="admin-heading">
            <div><small>{gallery.published ? 'Published' : 'Draft'} · {photos.length} {photos.length === 1 ? 'photo' : 'photos'}</small>
                <h1>{gallery.title}</h1></div>
            {gallery.published && <SiteLink href={publicUrl} target="_blank" inertia={false} rel="noopener" variant="secondary">
                View gallery <ArrowUpRight size={16} /></SiteLink>}
        </div>
        <form className="admin-settings admin-panel" onSubmit={save}>
            <TextField name="title" label="Collection name" required maxLength={60} value={form.data.title}
                error={form.errors.title} onChange={event => form.setData('title', event.target.value)} />
            <TextField name="introduction" label="Gallery introduction" multiline rows={3} maxLength={800}
                value={form.data.introduction} error={form.errors.introduction} onChange={event => form.setData('introduction', event.target.value)} />
            <TextField name="mobile_introduction" label="Mobile introduction" multiline rows={3} maxLength={400}
                placeholder="Leave blank to use the gallery introduction" value={form.data.mobile_introduction}
                error={form.errors.mobile_introduction} onChange={event => form.setData('mobile_introduction', event.target.value)} />
            <label><input type="checkbox" checked={photos.length > 0 && form.data.published}
                disabled={!photos.length} onChange={event => form.setData('published', event.target.checked)} /> Published</label>
            <Button type="submit" busy={form.processing}>Save collection</Button>
            {form.errors.published && <p role="alert">{form.errors.published}</p>}
        </form>
        <div className="admin-heading">
            <div><h2>Photographs</h2><p>The first photo is the cover. Add up to six JPEG, PNG or WebP images at a time.</p></div>
            <PhotoUpload url={url + '/photos'} />
        </div>
        {!photos.length && <p className="admin-empty">Add a photograph to enable publishing.</p>}
        <div className="admin-photos">
            {photos.map((item, index) => <Photo key={item.id} {...{ item, index }} last={index === photos.length - 1} url={url + '/photos'} />)}
        </div>
        {deleteError && <p role="alert">{deleteError}</p>}
        <Button variant="text" className="admin-delete" onClick={remove}>Delete collection</Button>
    </AdminLayout>;
}
