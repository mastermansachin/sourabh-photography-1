import { router, useForm } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { useState } from 'react';
import { Button, IconButton, SiteLink } from '../../components/Actions';
import { TextField, SelectField } from '../../components/Fields';
import AdminLayout from '../../components/AdminLayout';
import PhotoUpload from '../../components/PhotoUpload';

function PhotoSequence({ album, ids, change, error, adminUrl }) {
    const photos = new Map(album.photos.map(photo => [photo.id, photo]));
    function move(index, delta) {
        const order = [...ids];
        order.splice(index + delta, 0, ...order.splice(index, 1));
        change(order);
    }
    const remove = id => change(ids.filter(value => value !== id));
    return <section className="admin-panel study-photos">
        <div className="admin-heading">
            <h2>Photo sequence</h2>
            <SiteLink href={adminUrl + '/galleries/' + album.id} target="_blank" inertia={false} rel="noopener">
                Manage photos <ArrowUpRight size={14} />
            </SiteLink>
        </div>
        <p>Choose photos in display order. The first is the cover. Captions come from the gallery.</p>
        {error && <p role="alert">{error}</p>}
        <div className="study-upload">
            <p>{album.published ? 'New uploads will appear in the live gallery immediately.' : 'New uploads will be added to this draft gallery.'}</p>
            <PhotoUpload url={adminUrl + '/galleries/' + album.id + '/photos'} />
        </div>
        <div className="study-picker">
            {album.photos.map(photo => <Button variant="plain" key={photo.id} aria-pressed={ids.includes(photo.id)}
                title={photo.caption} onClick={() => ids.includes(photo.id) ? remove(photo.id) : change([...ids, photo.id])}>
                <img src={photo.preview} alt={photo.caption} loading="lazy" />
                {ids.includes(photo.id) && <span>{ids.indexOf(photo.id) + 1}</span>}
            </Button>)}
        </div>
        {ids.map((id, index) => <div key={id} className="admin-row">
            <small>{index ? String(index).padStart(2, '0') : 'Cover'}</small>
            <img src={photos.get(id)?.preview} alt="" />
            <div>{photos.get(id)?.caption}</div>
            <IconButton label="Move earlier" disabled={!index} onClick={() => move(index, -1)}><ArrowLeft /></IconButton>
            <IconButton label="Move later" disabled={index === ids.length - 1} onClick={() => move(index, 1)}><ArrowRight /></IconButton>
            <IconButton label="Remove from study" onClick={() => remove(id)}><X /></IconButton>
        </div>)}
    </section>;
}

export default function StudyEditor({ study, galleries, adminUrl }) {
    const base = adminUrl + '/case-studies';
    const [customSlug, setCustomSlug] = useState(!!study);
    const form = useForm({
        title: study?.title || '', slug: study?.slug || '', client: study?.client || '',
        location: study?.location || '', deliverables: study?.deliverables || '',
        brief: study?.brief || '', approach: study?.approach || '',
        portfolio_gallery_id: study?.portfolio_gallery_id || '', next_gallery_id: study?.next_gallery_id || '',
        photos: study?.photos || [], published: study?.published || false, featured: study?.featured || false,
    });
    const { data, setData, errors } = form;
    const album = galleries.find(item => item.id === data.portfolio_gallery_id);
    function update(name, value) {
        if (name === 'title' && !study && !customSlug) {
            const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
            setData({ ...data, title: value, slug });
        } else {
            if (name === 'slug') setCustomSlug(true);
            setData(name, value);
        }
    }
    function field(name, label, maxLength = 180, multiline = false) {
        return <TextField {...{ name, label, maxLength, multiline }} value={data[name]} error={errors[name]}
            required={name === 'title' || name === 'slug' || data.published}
            onChange={event => update(name, event.target.value)} />;
    }
    function selectCategory(event) {
        if (data.photos.length && !window.confirm('Switching category clears the photo sequence for this study. Continue?')) return;
        const id = Number(event.target.value);
        setData({ ...data, portfolio_gallery_id: id, photos: [], next_gallery_id: data.next_gallery_id === id ? '' : data.next_gallery_id });
    }
    function submit(event) {
        event.preventDefault();
        const options = { preserveScroll: false };
        if (study) form.patch(base + '/' + study.id, options);
        else form.post(base, options);
    }
    function remove() {
        if (window.confirm('Delete this case study? The gallery photos will be kept.')) router.delete(base + '/' + study.id);
    }
    return <AdminLayout title={study?.title || 'New case study'}>
        <form className="study-editor" onSubmit={submit}>
            <div className="admin-heading">
                <div><small>Portfolio · Case studies</small><h1>{study?.title || 'New case study'}</h1></div>
                <div className="actions">
                    {study?.published && galleries.find(item => item.id === study.portfolio_gallery_id)?.published &&
                        <SiteLink inertia={false} href={'/case-study/' + study.slug} target="_blank" rel="noopener">View live <ArrowUpRight size={14} /></SiteLink>}
                    <SiteLink href={base}>Cancel</SiteLink>
                    <Button type="submit" busy={form.processing}>{data.published ? 'Save & publish' : 'Save draft'}</Button>
                </div>
            </div>
            <div className="study-columns">
                <section className="admin-panel study-fields">
                    <h2>Project details</h2>
                    {field('title', 'Project title', 120)}
                    {field('slug', 'URL slug · /case-study/', 120)}
                    <SelectField label="Category" name="portfolio_gallery_id" required error={errors.portfolio_gallery_id}
                        value={data.portfolio_gallery_id} onChange={selectCategory}>
                        <option disabled value="">Choose a category</option>
                        {galleries.map(item => <option value={item.id} key={item.id}>{item.title}{!item.published && ' (draft)'}</option>)}
                    </SelectField>
                    {field('client', 'Client')}
                    {field('location', 'Location')}
                    {field('deliverables', 'Deliverables')}
                    {field('brief', 'The brief', 5000, true)}
                    {field('approach', 'Lighting & creative approach', 5000, true)}
                    <SelectField label="Next project" name="next_gallery_id" error={errors.next_gallery_id}
                        value={data.next_gallery_id} onChange={event => setData('next_gallery_id', Number(event.target.value) || '')}>
                        <option value="">None</option>
                        {galleries.filter(item => item.id !== album?.id).map(item =>
                            <option value={item.id} key={item.id}>{item.title}{!item.published && ' (draft)'}</option>)}
                    </SelectField>
                </section>
                <div>
                    <section className="admin-panel study-options">
                        <h2>Publication</h2>
                        <label><input type="checkbox" checked={data.published}
                            onChange={event => setData({ ...data, published: event.target.checked, featured: event.target.checked && data.featured })} /> Published</label>
                        <label><input type="checkbox" disabled={!data.published} checked={data.featured}
                            onChange={event => setData('featured', event.target.checked)} /> Open this study from the category card</label>
                        <p>Published studies appear in the gallery. Only one study can open directly from each category card.</p>
                    </section>
                    {album ? <PhotoSequence album={album} ids={data.photos} change={ids => setData('photos', ids)}
                        adminUrl={adminUrl} error={errors.photos || Object.entries(errors).find(([key]) => key.startsWith('photos.'))?.[1]} />
                        : <p className="admin-empty">Choose a category to select the cover and photographs.</p>}
                </div>
            </div>
            {study && <Button variant="text" className="admin-delete" onClick={remove}>Delete case study</Button>}
        </form>
    </AdminLayout>;
}
