import { useFilterMotion } from '../components/motion';
import { Button, SiteLink } from '../components/Actions';
import { useEffect, useRef, useState } from 'react';
import PhotoViewer from '../components/PhotoViewer';
import HeroSlider from '../components/HeroSlider';
import PortfolioMarquee from '../components/PortfolioMarquee';
import { ArrowRight } from 'lucide-react';
import PortfolioLayout from './PortfolioLayout';

function Statistic({ value, label }) {
    const output = useRef(null);
    useEffect(() => {
        const digits = value.match(/\d+/)?.[0];
        const preference = matchMedia('(prefers-reduced-motion: reduce)');
        if (!digits || preference.matches) return;
        const element = output.current;
        let frame;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            const start = performance.now();
            function count(now) {
                const progress = Math.min(1, Math.max(0, (now - start) / 1000));
                if (progress === 1 || preference.matches) {
                    element.textContent = value;
                    return;
                }
                element.textContent = value.replace(digits, Math.round(Number(digits) * (1 - (1-progress)**3)));
                frame = requestAnimationFrame(count);
            }
            frame = requestAnimationFrame(count);
        });
        observer.observe(element);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [value]);
    return <p><strong ref={output} aria-label={value}>{value}</strong>{label}</p>;
}

function useAlbum(url) {
    const [albums, setAlbums] = useState({});
    const album = albums[url];

    useEffect(() => {
        if (!url || album) return;
        const controller = new AbortController();
        async function loadPhotos() {
            try {
                const items = [];
                let page = 1;
                let more;
                do {
                    const response = await fetch(url + '?per_page=60&page=' + page, {
                        signal: controller.signal, headers: { Accept: 'application/json' },
                    });
                    if (!response.ok) throw new Error('Collection unavailable');
                    const { data, links } = await response.json();
                    items.push(...data.map(photo => ({ ...photo, title: photo.caption })));
                    more = links.next;
                    page++;
                } while (more);
                if (controller.signal.aborted) return;
                setAlbums(previous => ({ ...previous, [url]: { items } }));
            } catch {
                if (!controller.signal.aborted) setAlbums(previous => ({ ...previous, [url]: { error: true } }));
            }
        }
        loadPhotos();
        return () => controller.abort();
    }, [url, album]);

    return [album, () => setAlbums(previous => ({ ...previous, [url]: null }))];
}

function Collections({ collections }) {
    const [filter, select] = useState('All');
    const active = collections.find(item => item.title === filter);
    const [album, retry] = useAlbum(active?.photosUrl);
    const filters = useFilterMotion(filter);
    return <section className="wrap" id="portfolio">
        <div className="intro">
            <div><span className="folio-label">01 // Selected work</span><h2>Portfolio Collections</h2></div>
            <p>Commercial, architectural, and editorial commissions.</p>
        </div>
        <div ref={filters} id="categories" role="group" aria-label="Filter collections">
            {['All', ...collections.map(item => item.title)].map(title =>
                <Button variant="filter" key={title} aria-pressed={filter === title} onClick={() => select(title)}>{title}</Button>
            )}
        </div>
        <div className="collection-results">
            {active ? <div className="gallery album" data-category={active.title} key={active.photosUrl}>
                <div className="album-heading">
                    <span role="status">{active.title} · {active.count} {active.count === 1 ? 'photo' : 'photos'}</span>
                    <SiteLink href={active.project ?? active.url}>{active.project ? 'View case study' : 'View gallery'} <ArrowRight size={16} /></SiteLink>
                </div>
                {album?.error ? <p role="alert">Couldn’t load these photos. <Button variant="text" onClick={retry}>Try again</Button></p> : album ? <PhotoViewer items={album.items} embedded /> :
                    <div className="masonry" aria-busy="true" aria-label="Loading photographs">
                        {Array.from({length: Math.min(active.count, 6)}, (_, index) => <div className="photo-placeholder" key={index} />)}
                    </div>}
            </div> : <div className="grid" aria-live="polite">
                {collections.map(item =>
                    <SiteLink variant="plain" className="card" data-category={item.title} key={item.title} href={item.project ?? item.url}>
                        <img src={item.cover} srcSet={item.thumbnail + ' 720w, ' + item.cover + ' 1440w'}
                            sizes="(max-width: 760px) 100vw, 60vw" loading="lazy" alt="" />
                        <div>
                            <h3>{item.title}</h3>
                            <div className="card-meta">
                                <small aria-hidden="true">{item.count} {item.count === 1 ? 'Shot' : 'Shots'}</small>
                                <span className="explore">
                                    Explore {item.count} {item.count === 1 ? 'Photo' : 'Photos'}
                                    <ArrowRight size={18} aria-hidden="true" />
                                </span>
                            </div>
                        </div>
                        <span className="circle" aria-hidden="true"><ArrowRight /></span>
                    </SiteLink>
                )}
            </div>}
        </div>
    </section>;
}

export default function Home({ collections, contact, home }) {
    return <PortfolioLayout>
        <main>
            <HeroSlider home={home} contact={contact} />
            <Collections collections={collections} />
            <PortfolioMarquee collections={collections} />
            <section className="stats">
                <div className="wrap"><span className="folio-label">02 // The studio</span></div>
                <div className="wrap">
                    {home.stats.map(({ value, label }, index) =>
                        <Statistic key={index} label={label} value={value.replaceAll('{count}', collections.length)} />)}
                </div>
            </section>
            <section className="wrap" id="contact">
                <span className="folio-label">03 // Commissions</span>
                <h2>Have a campaign or shoot in mind?</h2>
                <p>Available for commercial commissions, executive portraiture, and institutional assignments.</p>
                <SiteLink variant="primary" href={contact}>Request a Quote</SiteLink>
            </section>
        </main>
    </PortfolioLayout>;
}
