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

function Editor({ section, content, adminUrl }) {
    const form = useForm(content);
    const { data, errors, setData } = form;
    function field(name, label, maxLength, rows, props = {}) {
        return <TextField {...{ name, label, maxLength, rows }} multiline={!!rows} required
            value={data[name] ?? ''} error={errors[name]} onChange={e => setData(name, e.target.value)} {...props} />;
    }
    function save(event) {
        event.preventDefault();
        form.transform(values => {
            if (section === 'about') return { ...values, clients: lines(values.clients) };
            if (section === 'services') return { groups: values.groups.map(group => ({ ...group, categories: lines(group.categories) })) };
            return values;
        });
        form.patch(adminUrl + '/content/' + section, {
            preserveScroll: true,
            onSuccess: page => {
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
                        onBefore={() => !form.isDirty || window.confirm('Discard unsaved edits?')}>{title}</SiteLink>)}
            </nav>
            <p>Edit each gallery introduction under <SiteLink href={adminUrl + '/categories'}>Categories</SiteLink>.</p>
        </aside>
        <div className="content-fields">
            <div className="admin-heading">
                <h2>{sections[section]}</h2>
                <Button type="submit" busy={form.processing} disabled={!form.isDirty}>Save changes</Button>
            </div>
            {form.hasErrors && <p role="alert">{Object.values(errors)[0]}</p>}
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
    </AdminLayout>;
}
