import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Archive, ArchiveRestore, ArrowLeft, ArrowRight, CheckCheck, Inbox, Mail, MailOpen, Phone } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { Button, SiteLink } from '../../components/Actions';
import '../../../css/enquiries.css';

const folders = [
    ['inbox', 'Inbox', Inbox],
    ['unread', 'Unread', Mail],
    ['replied', 'Replied', CheckCheck],
    ['archived', 'Archived', Archive],
];

function date(value, time = false) {
    return new Date(value).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric',
        ...(time && { hour: 'numeric', minute: '2-digit' }),
    });
}

function state(item) {
    return item.replied_at ? 'Replied' : item.read_at ? 'Read' : 'Unread';
}

function Brief({ item, url }) {
    const [pending, setPending] = useState(null);
    function action(key, label, Icon, variant = 'secondary') {
        return <Button variant={variant} disabled={!!pending} busy={pending === key}
            onClick={() => {
                setPending(key);
                router.patch(url + '/' + item.id, { action: key }, {
                    preserveScroll: true, replace: true, onFinish: () => setPending(null),
                });
            }}><Icon size={16} />{label}</Button>;
    }
    return <article className="admin-panel enquiry-brief" aria-label="Enquiry details">
        <div className="brief-heading">
            <small>Enquiry #{item.id}</small>
            <span>{item.archived_at && 'Archived · '}{state(item)}</span>
        </div>
        <h2>{item.name}</h2>
        <p>Received {date(item.created_at, true)} IST</p>
        <div className="brief-contact">
            {item.email && <SiteLink href={'mailto:' + item.email}><Mail size={16} />{item.email}</SiteLink>}
            {item.phone && <SiteLink href={'tel:' + item.phone.replace(/[^+0-9]/g, '')}><Phone size={16} />{item.phone}</SiteLink>}
        </div>
        <dl>
            <div><dt>Service</dt><dd>{item.project_type || 'General enquiry'}</dd></div>
            <div><dt>Estimated shoot date</dt><dd>{item.shoot_date ? date(item.shoot_date) : 'Not specified'}</dd></div>
        </dl>
        <small>Project brief</small>
        <div className="brief-message">{item.message}</div>
        <div className="actions">
            {item.archived_at ? action('restore', 'Restore to inbox', ArchiveRestore, 'primary') : <>
                {!item.read_at && action('read', 'Mark as read', MailOpen)}
                {!item.replied_at && action('replied', 'Mark as replied', CheckCheck, 'primary')}
                {action('archive', 'Archive', Archive, 'text')}
            </>}
        </div>
        <div className="brief-history">
            {item.read_at && <p>Read {date(item.read_at, true)} IST</p>}
            {item.replied_at && <p>Replied {date(item.replied_at, true)} IST</p>}
            {item.archived_at && <p>Archived {date(item.archived_at, true)} IST</p>}
        </div>
    </article>;
}

export default function Enquiries({ adminUrl, folder, counts, rows, selected, page, last }) {
    const url = adminUrl + '/enquiries';
    const list = url + '?folder=' + folder + '&page=';
    return <AdminLayout title="Enquiries">
        <small>Studio correspondence</small>
        <h1>Enquiries</h1>
        <nav className="enquiry-tabs" aria-label="Enquiry folders">
            {folders.map(([key, label, Icon]) =>
                <SiteLink key={key} variant="filter" href={url + '?folder=' + key} aria-current={folder === key ? 'page' : undefined}>
                    <Icon size={16} />{label} <span>{counts[key]}</span>
                </SiteLink>)}
        </nav>
        {selected ? <div className="enquiry-columns">
            <section aria-label="Enquiry list">
                {rows.map(item => <SiteLink key={item.id} className="enquiry-row" variant="plain"
                    href={list + page + '&view=' + item.id} aria-current={selected.id === item.id ? 'true' : undefined}>
                    <div><span>{item.name}</span><time dateTime={item.created_at}>{date(item.created_at)}</time></div>
                    <div><p>{item.project_type || 'General enquiry'}</p><span className={'enquiry-state ' + state(item)}>{state(item)}</span></div>
                </SiteLink>)}
                {last > 1 && <nav className="enquiry-pages" aria-label="Enquiry pages">
                    {page > 1 && <SiteLink href={list + (page - 1)}><ArrowLeft size={15} />Previous</SiteLink>}
                    <span>Page {page} of {last}</span>
                    {page < last && <SiteLink href={list + (page + 1)}>Next<ArrowRight size={15} /></SiteLink>}
                </nav>}
            </section>
            <Brief key={selected.id} item={selected} url={url} />
        </div> : <div className="admin-empty"><Inbox size={30} /><h2>{folder === 'inbox' ? 'Your inbox is empty' : 'No ' + folder + ' enquiries'}</h2></div>}
    </AdminLayout>;
}
