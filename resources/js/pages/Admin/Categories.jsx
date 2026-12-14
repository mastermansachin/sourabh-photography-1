import { router } from '@inertiajs/react';
import { ArrowDown, ArrowUp, Images, Pencil } from 'lucide-react';
import { useState } from 'react';
import { IconButton, SiteLink } from '../../components/Actions';
import AdminLayout from '../../components/AdminLayout';
import NewCollection from '../../components/NewCollection';

export default function Categories({ galleries, adminUrl }) {
    const [moving, setMoving] = useState(false);
    function move(url, direction) {
        setMoving(true);
        router.patch(url + '/position', { direction }, { preserveScroll: true, onFinish: () => setMoving(false) });
    }
    return <AdminLayout title="Categories">
        <div className="admin-heading">
            <div><small>Portfolio</small><h1>Categories</h1></div>
            <NewCollection adminUrl={adminUrl} />
        </div>
        <p>Each collection is a category. Published collections appear in this order across the portfolio.</p>
        <div className="category-list">
            {galleries.map((album, i) => <div className="admin-row" key={album.url}>
                <small>{String(i + 1).padStart(2, '0')}</small>
                <div className="admin-thumb">{album.thumbnail ? <img src={album.thumbnail} alt="" /> : <Images size={18} />}</div>
                <SiteLink href={album.url}>{album.title}</SiteLink>
                <span>{album.count} {album.count === 1 ? 'photo' : 'photos'}</span>
                <small>{album.published ? 'Published' : 'Draft'}</small>
                <IconButton label={'Move ' + album.title + ' up'} disabled={moving || !i} onClick={() => move(album.url, 'up')}><ArrowUp /></IconButton>
                <IconButton label={'Move ' + album.title + ' down'} disabled={moving || i === galleries.length - 1} onClick={() => move(album.url, 'down')}><ArrowDown /></IconButton>
                <SiteLink variant="secondary" href={album.url}><Pencil size={15} />Edit collection</SiteLink>
            </div>)}
        </div>
    </AdminLayout>;
}
