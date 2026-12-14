import { BookOpen, Pencil, Plus } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { SiteLink } from '../../components/Actions';

export default function Studies({ adminUrl, studies }) {
    const url = adminUrl + '/case-studies';
    return <AdminLayout title="Case studies">
        <div className="admin-heading">
            <div><small>Portfolio</small><h1>Case studies</h1></div>
            <SiteLink href={url + '/create'} variant="primary"><Plus size={17} />New case study</SiteLink>
        </div>
        {!studies.length && <p className="admin-empty">Create a case study to tell the story behind a shoot.</p>}
        {studies.map(study => <SiteLink key={study.id} href={url + '/' + study.id} className="admin-row study-row" variant="plain">
            <BookOpen size={22} />
            <div>{study.title}<p>{study.category}{study.featured && ' · Category cover link'}</p></div>
            <span>{study.count} {study.count === 1 ? 'photo' : 'photos'}</span>
            <small>{study.status}</small>
            <Pencil size={16} />
        </SiteLink>)}
    </AdminLayout>;
}
