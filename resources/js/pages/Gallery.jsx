import { useFilterMotion } from '../components/motion';
import { SiteLink } from '../components/Actions';
import { Head } from '@inertiajs/react';
import PhotoViewer from '../components/PhotoViewer';
import { useEffect, useRef } from 'react';
import PortfolioLayout from './PortfolioLayout';

export default function Gallery({ introduction, mobileIntroduction, active, items, gallery, collections }) {
    const title = active || 'All Photography';
    const categories = [{ title: 'All', url: gallery }, ...collections];
    const studies = collections.find(item => item.title === active)?.studies || [];
    const filters = useFilterMotion(active);
    const selected = useRef(null);

    useEffect(() => {
        selected.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }, [active]);

    return <PortfolioLayout>
        <Head title={title + ' · Saurabh Photography'} />
        <main className="wrap gallery" data-category={active}>
            <div className="gallery-heading">
                <span className="folio-label">01 // Collection</span><h1>{title}</h1>
                {studies.map(study => <p key={study.url}><SiteLink inertia href={study.url}>View case study — {study.title} ↗</SiteLink></p>)}
                {introduction && <p className="desktop">{introduction}</p>}
                {(mobileIntroduction || introduction) && <p className="mobile">{mobileIntroduction || introduction}</p>}
            </div>
            <div className="gallery-body">
                <nav ref={filters} aria-label="Photography categories" className="switcher">
                    {categories.map(category => {
                        const isActive = category.title === (active || 'All');
                        return <SiteLink inertia preserveState variant="filter" key={category.title} href={category.url} ref={isActive ? selected : null}
                            aria-current={isActive ? 'page' : undefined}>{category.title}</SiteLink>;
                    })}
                </nav>
                <PhotoViewer key={title} items={items} />
            </div>
        </main>
    </PortfolioLayout>;
}
