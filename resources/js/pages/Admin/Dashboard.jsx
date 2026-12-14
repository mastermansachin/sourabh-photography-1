import { ArrowUpRight, Images, Layers, Mail } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { SiteLink } from '../../components/Actions';

export default function Dashboard({ galleries, enquiries, recent }) {
    const photos = galleries.reduce((total, album) => total + album.count, 0);
    return <AdminLayout title="Dashboard">
        <small>Studio overview</small><h1>Dashboard</h1>
        <div className="admin-stats">
            <div><Layers />Collections<strong>{galleries.length}</strong></div>
            <div><Images />Photographs<strong>{photos}</strong></div>
            <div><Mail />Enquiries<strong>{enquiries}</strong></div>
        </div>
        <div className="admin-split">
            <section><h2>Portfolio collections</h2>
                {galleries.map(album => <SiteLink className="admin-row" href={album.url} key={album.title}>
                    <img src={album.thumbnail} alt="" />{album.title}
                    <span>{album.count} photos</span><ArrowUpRight size={18} />
                </SiteLink>)}
            </section>
            <section><h2>Latest enquiries</h2>
                {!recent.length && <p>No enquiries yet.</p>}
                {recent.map(item => <div className="admin-row" key={item.id}>
                    <div>{item.name}<p>{item.project_type || 'General enquiry'}</p></div>
                    <span>{new Date(item.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
                </div>)}
            </section>
        </div>
    </AdminLayout>;
}
