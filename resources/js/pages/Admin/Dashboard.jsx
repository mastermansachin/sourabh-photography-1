import NewCollection from '../../components/NewCollection';
import { ArrowUpRight, Images, Layers, Mail } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { SiteLink } from '../../components/Actions';

export default function Dashboard({ galleries, enquiries, unread, recent, adminUrl }) {
    const inbox = adminUrl + '/enquiries';
    const photos = galleries.reduce((total, album) => total + album.count, 0);
    return <AdminLayout title="Dashboard">
        <div className="admin-heading">
            <div><small>Studio overview</small><h1>Dashboard</h1></div>
            <NewCollection adminUrl={adminUrl} />
        </div>
        <div className="admin-stats">
            <SiteLink variant="plain" href={adminUrl + '/categories'}><Layers />Collections<strong>{galleries.length}</strong></SiteLink>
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
