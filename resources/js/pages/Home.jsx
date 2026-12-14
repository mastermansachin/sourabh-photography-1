import { useFilterMotion } from '../components/motion';
import { Button, SiteLink } from '../components/Actions';
import { useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import PortfolioLayout from './PortfolioLayout';

function Collections({ collections }) {
    const [filter, select] = useState('All');
    const filters = useFilterMotion(filter);
    return <section className="wrap" id="portfolio">
        <div className="intro">
            <h2>Portfolio Collections</h2>
            <p>Nine specialized disciplines across commercial, architectural, and editorial commissions.</p>
        </div>
        <div ref={filters} id="categories" role="group" aria-label="Filter collections">
            {['All', ...collections.map(item => item.title)].map(title =>
                <Button variant="filter" key={title} aria-pressed={filter === title} onClick={() => select(title)}>{title}</Button>
            )}
        </div>
        <div className="grid" aria-live="polite">
            {collections.filter(item => filter === 'All' || item.title === filter).map(item =>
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
        </div>
    </section>;
}

export default function Home({ collections, contact }) {
    return <PortfolioLayout>
        <main>
            <section className="hero">
                <picture>
                    <source media="(max-width: 760px)" srcSet="/images/portfolio/hero-mobile.webp" />
                    <img src="/images/portfolio/hero.webp" alt="Executive portrait in a sunlit office" fetchPriority="high" />
                </picture>
                <div className="wrap">
                    <h1>Visuals Built for Brands, Leaders &amp; Spaces.</h1>
                    <p className="desktop">Gallery-grade commercial, editorial, and institutional photography crafted with architectural precision, controlled studio lighting, and quiet confidence.</p>
                    <p className="mobile">Gallery-grade commercial &amp; editorial photography.</p>
                    <div className="actions">
                        <SiteLink variant="primary" href="#portfolio">Explore Portfolio</SiteLink>
                        <SiteLink variant="secondary" className="desktop" href={contact}>Get in Touch</SiteLink>
                    </div>
                </div>
                <SiteLink variant="plain" className="scroll desktop" href="#portfolio">Scroll<ArrowDown size={16} /></SiteLink>
            </section>
            <Collections collections={collections} />
            <section className="stats desktop">
                <div className="wrap">
                    <p><strong>10+ Years</strong>Commercial Experience</p>
                    <p><strong>9 Specialized</strong>Photography Verticals</p>
                    <p><strong>End-to-End</strong>Studio &amp; On-Location</p>
                    <p><strong>48-Hour</strong>Fast Editorial Delivery</p>
                </div>
            </section>
            <section className="wrap desktop" id="contact">
                <h2>Have a campaign or shoot in mind?</h2>
                <p>Available for commercial commissions, executive portraiture, and institutional assignments.</p>
                <SiteLink variant="primary" href={contact}>Request a Quote</SiteLink>
            </section>
        </main>
    </PortfolioLayout>;
}
