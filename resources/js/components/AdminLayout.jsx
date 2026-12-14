import { Head, router, usePage } from '@inertiajs/react';
import { ArrowUpRight, LogOut, LayoutDashboard, Layers, Mail, BookOpen, Settings } from 'lucide-react';
import { Button, SiteLink } from './Actions';
import '@fontsource/alata/latin-400.css';
import '@fontsource/playfair/latin-500.css';
import '../../css/home.css';
import '../../css/controls.css';
import '../../css/motion.css';
import '../../css/admin.css';

export default function AdminLayout({ title, login, children }) {
    const { component, props: { adminUrl, status } } = usePage();
    return <div id="top" className="admin">
        <Head title={title + ' · Saurabh Studio'}><meta name="robots" content="noindex,nofollow" /></Head>
        <header><div className="wrap bar">
            <SiteLink href={adminUrl} variant="plain" className="brand">Saurabh<small>Studio administration</small></SiteLink>
            <nav>
                {!login && <SiteLink href={adminUrl} aria-current={component === 'Admin/Dashboard' ? 'page' : undefined}><LayoutDashboard size={16} />Dashboard</SiteLink>}
                {!login && <SiteLink href={adminUrl + '/categories'} aria-current={['Admin/Categories', 'Admin/Gallery'].includes(component) ? 'page' : undefined}>
                    <Layers size={16} />Categories
                </SiteLink>}
                {!login && <SiteLink href={adminUrl + '/case-studies'} aria-current={component.startsWith('Admin/Stud') ? 'page' : undefined}>
                    <BookOpen size={16} />Case studies
                </SiteLink>}
                {!login && <SiteLink href={adminUrl + '/enquiries'} aria-current={component === 'Admin/Enquiries' ? 'page' : undefined}>
                    <Mail size={16} />Enquiries
                </SiteLink>}
                {!login && <SiteLink href={adminUrl + '/content/home'} aria-current={component === 'Admin/Content' ? 'page' : undefined}>
                    <Settings size={16} />Website
                </SiteLink>}
                <SiteLink href="/" target="_blank" rel="noopener" inertia={false}>View site <ArrowUpRight size={16} /></SiteLink>
                {!login && <Button variant="secondary" onClick={() => router.post(adminUrl + '/logout')}>Sign out <LogOut size={16} /></Button>}
            </nav>
        </div></header>
        <main className="wrap">
            {status && <p role="status">{status}</p>}
            {children}
        </main>
    </div>;
}
