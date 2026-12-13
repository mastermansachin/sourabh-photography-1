import { Head, Link } from '@inertiajs/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Grid2X2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import PortfolioLayout from './PortfolioLayout';
import '../../css/gallery.css';

function PhotoViewer({ items }) {
    const [index, select] = useState(Math.min(2, items.length - 1));
    const [preview, showPreview] = useState(true);
    const [open, setOpen] = useState(false);
    const [twoColumns, setTwoColumns] = useState(false);
    const modal = useRef(null);
    const touch = useRef(null);
    const current = items[index];

    useEffect(() => {
        if (open) modal.current.showModal();
    }, [open]);

    if (!current) return <p>No photos in this collection yet.</p>;

    function move(step) {
        select(i => (i + step + items.length) % items.length);
    }

    function endSwipe(event) {
        const start = touch.current;
        touch.current = null;
        if (!start || event.touches.length) return;
        const end = event.changedTouches[0];
        const distance = end.clientX - start.clientX;
        if (Math.abs(distance) > 50 && Math.abs(distance) > Math.abs(end.clientY - start.clientY)) {
            move(distance < 0 ? 1 : -1);
        }
    }

    function view(i) {
        select(i);
        showPreview(true);
        setOpen(true);
    }

    const count = [index + 1, items.length].map(n => String(n).padStart(2, '0')).join(' / ');
    const previous = <button aria-label="Previous photo" onClick={() => move(-1)}><ChevronLeft /></button>;
    const next = <button aria-label="Next photo" onClick={() => move(1)}><ChevronRight /></button>;

    return <>
        <button className="density circle" aria-label="Two-column layout" aria-pressed={twoColumns}
            onClick={() => setTwoColumns(!twoColumns)}><Grid2X2 /></button>
        <section className={'masonry' + (twoColumns ? ' paired' : '')} aria-label="Gallery photos">
            {items.map((item, i) =>
                <figure key={item.image}>
                    <button className="photo" aria-label={'View ' + item.title} onClick={() => view(i)}>
                        <img src={item.preview} alt={item.title} loading={i < 4 ? 'eager' : 'lazy'} />
                        <span className="caption">
                            <span>{item.title}<small>View Project</small></span>
                            <ArrowUpRight />
                        </span>
                    </button>
                </figure>
            )}
        </section>
        {preview && <aside className="preview desktop" aria-label="Quick preview">
            <button className="selected" onClick={() => view(index)}>
                <img src={current.preview} alt="" />{current.title}
            </button>
            {previous}<output>{count}</output>{next}
            <button aria-label="Close preview" onClick={() => showPreview(false)}><X /></button>
        </aside>}
        <dialog ref={modal} className="lightbox" aria-label="Photo viewer"
            onClose={() => setOpen(false)}
            onKeyDown={event => {
                if (event.key === 'ArrowLeft') move(-1);
                if (event.key === 'ArrowRight') move(1);
            }}>
            {open && <>
                <div className="viewer-top">
                    <output>{count}</output>
                    <button aria-label="Close viewer" onClick={() => modal.current.close()}><X /></button>
                </div>
                <div className="viewer-photo">
                    <img src={current.image} alt={current.title}
                        onTouchStart={event => { touch.current = event.touches.length === 1 ? event.touches[0] : null; }}
                        onTouchEnd={endSwipe} />
                    <span className="mobile" aria-live="polite">{current.title}</span>
                </div>
                <div className="viewer-bottom">
                    {previous}<span className="desktop" aria-live="polite">{current.title}</span>{next}
                </div>
            </>}
        </dialog>
    </>;
}

export default function Gallery({ active, items, gallery, collections }) {
    const title = active || 'All Photography';
    const categories = [{ title: 'All', url: gallery }, ...collections];
    const project = collections.find(item => item.title === active)?.project;
    const selected = useRef(null);

    useEffect(() => {
        selected.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    }, [active]);

    return <PortfolioLayout>
        <Head title={title + ' · Saurabh Photography'} />
        <main className="wrap gallery" data-category={active}>
            <div className="gallery-heading">
                <h1>{title}</h1>
                {project && <p><Link href={project}>View case study — Apex Manufacturing ↗</Link></p>}
                {active === 'Business Portraits' && <>
                    <p className="desktop">Refined executive headshots, leadership branding, and cohesive corporate team imagery crafted for annual reports, press features, and modern digital presence.</p>
                    <p className="mobile">Executive headshots, leadership branding, and cohesive corporate team imagery crafted for annual reports and press.</p>
                </>}
            </div>
            <div className="gallery-body">
                <nav aria-label="Photography categories" className="switcher">
                    {categories.map(category => {
                        const isActive = category.title === (active || 'All');
                        return <Link key={category.title} href={category.url} ref={isActive ? selected : null}
                            aria-current={isActive ? 'page' : undefined}>{category.title}</Link>;
                    })}
                </nav>
                <PhotoViewer key={title} items={items} />
            </div>
        </main>
    </PortfolioLayout>;
}
