import HeroSlidesEditor from '../../components/HeroSlidesEditor';
import { useEffect, useRef, useState } from 'react';
import { preparePhoto } from '../../components/PhotoUpload';
import { useForm } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { Button, IconButton, SiteLink } from '../../components/Actions';
import { TextField } from '../../components/Fields';

const sections = {
    home: 'Homepage',
    about: 'About & clients',
    services: 'Services',
    contact: 'Contact & footer',
};

function ServiceGroups({ groups, change, errors }) {
    function move(index, step) {
        const next = [...groups];
        next.splice(index + step, 0, ...next.splice(index, 1));
        change(next);
    }
    return <>
        <p>List one service per line. The booking form uses the same names and order.</p>
        {groups.map((group, index) => {
            const prefix = 'groups.' + index;
            const update = fields => change(groups.map((item, i) => i === index ? { ...item, ...fields } : item));
            return <section key={index} className="admin-panel">
                <div className="admin-heading">
                    <small>Group {index + 1}</small>
                    <div className="actions">
                        <IconButton label="Move group up" disabled={!index} onClick={() => move(index, -1)}><ArrowUp /></IconButton>
                        <IconButton label="Move group down" disabled={index === groups.length - 1} onClick={() => move(index, 1)}><ArrowDown /></IconButton>
                        <IconButton label="Remove group" disabled={groups.length === 1}
                            onClick={() => change(groups.filter((_, i) => i !== index))}><Trash2 /></IconButton>
                    </div>
                </div>
                <TextField name={prefix + '.title'} label="Group name" required maxLength={60} value={group.title}
                    error={errors[prefix + '.title']} onChange={e => update({ title: e.target.value })} />
                <TextField name={prefix + '.categories'} label="Services" multiline rows={5} required
                    value={group.categories.join('\n')} onChange={e => update({ categories: e.target.value.split('\n') })}
                    error={listError(errors, prefix + '.categories')} />
            </section>;
        })}
        <Button variant="secondary" disabled={groups.length >= 12} onClick={() => change([...groups, { title: '', categories: [] }])}>
            <Plus size={16} />Add group
        </Button>
    </>;
}

function listError(errors, prefix) {
    return errors[prefix] || Object.entries(errors).find(([key]) => key.startsWith(prefix + '.'))?.[1];
}

const lines = items => items.map(item => item.trim()).filter(Boolean);

const imageLabels = { desktop: 'Desktop hero', mobile: 'Mobile hero', portrait: 'About portrait' };

function ImageField({ slot, original, current, pending, change, busy, setPreparing }) {
    const input = useRef(null);
    const [preview, setPreview] = useState();
    const [error, setError] = useState('');
    useEffect(() => {
        if (!pending) return;
        const url = URL.createObjectURL(pending);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [pending]);

    async function choose(event) {
        const file = event.target.files[0];
        event.target.value = '';
        if (!file) return;
        setError('');
        setPreparing(true);
        try {
            change(await preparePhoto(file));
        } catch (exception) {
            setError(exception.message || 'Could not prepare this image.');
        } finally {
            setPreparing(false);
        }
    }
    const label = imageLabels[slot];
    return <div className={'content-image ' + slot}>
        <small>{label}</small>
        <img src={pending ? preview : pending === null ? original : current} alt={label + ' preview'} />
        <input hidden ref={input} aria-label={label} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} />
        <div className="actions">
            <Button variant="secondary" disabled={busy} onClick={() => input.current.click()}>Replace</Button>
            {pending !== undefined
                ? <Button variant="text" disabled={busy} onClick={() => change(undefined)}>Undo</Button>
                : current !== original && <Button variant="text" disabled={busy} onClick={() => change(null)}>Restore original</Button>}
        </div>
        {error && <p role="alert">{error}</p>}
    </div>;
}

function Editor({ section, content, adminUrl, originals }) {
    const form = useForm(content);
    const [pending, setPending] = useState({});
    const [preparing, setPreparing] = useState(false);
    const busy = preparing || form.processing;
    const dirty = form.isDirty || Object.keys(pending).length > 0;
    function changeImage(slot, file) {
        setPending(previous => {
            const next = { ...previous };
            if (file === undefined) delete next[slot];
            else next[slot] = file;
            return next;
        });
    }
    const { data, errors, setData } = form;
    function field(name, label, maxLength, rows, props = {}) {
        return <TextField {...{ name, label, maxLength, rows }} multiline={!!rows} required
            value={data[name] ?? ''} error={errors[name]} onChange={e => setData(name, e.target.value)} {...props} />;
    }
    function save(event) {
        event.preventDefault();
        if (busy || !dirty) return;
        form.transform(({ images, ...values }) => {
            const payload = { ...values, _method: 'patch' };
            if (section === 'about') payload.clients = lines(values.clients);
            if (section === 'services') payload.groups = values.groups.map(group => ({ ...group, categories: lines(group.categories) }));
            for (const [slot, file] of Object.entries(pending)) {
                if (file) payload[slot] = file;
                else payload['reset_' + slot] = true;
            }
            return payload;
        });
        form.post(adminUrl + '/content/' + section, {
            preserveScroll: true,
            onSuccess: page => {
                setPending({});
                form.setData(page.props.content);
                form.setDefaults(page.props.content);
            },
            onError: () => requestAnimationFrame(() => document.querySelector('[aria-invalid=true]')?.focus()),
        });
    }
    return <form className="content-editor" onSubmit={save}>
        <aside>
            <nav aria-label="Website sections">
                {Object.entries(sections).map(([key, title]) =>
                    <SiteLink key={key} href={adminUrl + '/content/' + key} aria-current={key === section ? 'page' : undefined}
                        onBefore={() => !dirty || window.confirm('Discard unsaved edits?')}>{title}</SiteLink>)}
            </nav>
            <p>Edit each gallery introduction under <SiteLink href={adminUrl + '/categories'}>Categories</SiteLink>.</p>
        </aside>
        <div className="content-fields">
            <div className="admin-heading">
                <h2>{sections[section]}</h2>
                <Button type="submit" busy={busy} disabled={!dirty}>{preparing ? 'Compressing…' : 'Save changes'}</Button>
            </div>
            {form.hasErrors && <p role="alert">{Object.values(errors)[0]}</p>}
            {data.images && <section className="admin-panel">
                <div className="content-images">
                    {Object.entries(originals).map(([slot, original]) =>
                        <ImageField key={slot} {...{ slot, original, busy, setPreparing }} current={data.images[slot]} pending={pending[slot]}
                            change={file => changeImage(slot, file)} />)}
                </div>
                {field('image_alt', 'Image alternative text', 180)}
                <p>JPEG, PNG or WebP. Images are compressed automatically and published when you save.</p>
            </section>}
            {section === 'home' && <>
                <section className="admin-panel">
                    {field('heading', 'Homepage heading', 120)}
                    {field('description', 'Description', 500, 4)}
                    {field('mobile_description', 'Mobile description', 240, 3, { required: false, placeholder: 'Uses the main description when empty' })}
                </section>
                <section className="admin-panel">
                    <h2>Studio statistics</h2>
                    <p>Use <code>{'{count}'}</code> to include the number of published collections.</p>
                    {data.stats.map((stat, i) => <div className="stat-pair" key={i}>
                        {['value', 'label'].map(key => {
                            const name = 'stats.' + i + '.' + key;
                            return <TextField key={key} name={name} label={(key === 'value' ? 'Value ' : 'Label ') + (i + 1)}
                                value={stat[key]} required maxLength={key === 'value' ? 40 : 60} error={errors[name]}
                                onChange={e => setData('stats', data.stats.map((item, j) => i === j ? { ...item, [key]: e.target.value } : item))} />;
                        })}
                    </div>)}
                </section>
            </>}
            {section === 'about' && <section className="admin-panel">
                {field('heading', 'About heading', 120)}
                {field('bio', 'Biography', 3000, 6)}
                {field('extra', 'Additional desktop text', 2000, 4, { required: false })}
                <TextField name="clients" label="Clients & collaborations · one per line" multiline rows={6}
                    value={data.clients.join('\n')} error={listError(errors, 'clients')}
                    onChange={e => setData('clients', e.target.value.split('\n'))} />
            </section>}
            {section === 'services' && <ServiceGroups groups={data.groups} errors={errors} change={groups => setData('groups', groups)} />}
            {section === 'contact' && <section className="admin-panel">
                {field('phone', 'Phone', 40, null, { type: 'tel' })}
                {field('email', 'Contact email', 190, null, { type: 'email' })}
                <p>This address appears on the website and receives new enquiries.</p>
                {field('address', 'Studio address', 400, 3)}
                {field('directions', 'Google Maps directions link', 2048, null, { type: 'url' })}
                {field('hours', 'Studio hours', 200)}
                {field('footer', 'Footer description', 400, 3)}
            </section>}
        </div>
    </form>;
}

export default function Content(props) {
    return <AdminLayout title="Website">
        <div className="admin-heading"><div><small>Studio administration</small><h1>Website</h1></div></div>
        <Editor key={props.section} {...props} />
        {props.slideshow && <HeroSlidesEditor key={JSON.stringify(props.slideshow.slides)} {...props} />}
    </AdminLayout>;
}
