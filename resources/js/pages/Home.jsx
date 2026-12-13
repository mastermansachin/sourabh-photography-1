import { useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import PortfolioLayout from './PortfolioLayout';

function Collections({ collections }) {
    const [filter, select] = useState('All');
    return <section className="wrap" id="portfolio">
        <div className="intro">
            <h2>Portfolio Collections</h2>
            <p>Nine specialized disciplines across commercial, architectural, and editorial commissions.</p>
        </div>
        <div id="categories" role="group" aria-label="Filter collections">
            {['All', ...collections.map(item => item.title)].map(title =>
                <button key={title} aria-pressed={filter === title} onClick={() => select(title)}>{title}</button>
            )}
        </div>
        <div className="grid" aria-live="polite">
            {collections.filter(item => filter === 'All' || item.title === filter).map(item =>
                <a className="card" key={item.title} href={item.url}>
                    <img src={item.cover} srcSet={item.thumbnail + ' 720w, ' + item.cover + ' 1440w'}
                        sizes="(max-width: 760px) 100vw, 60vw" loading="lazy" alt="" />
                    <div>
                        <h3>{item.title}</h3>
                        <small>{item.count} {item.count === 1 ? 'Shot' : 'Shots'}</small>
                    </div>
                    <span className="circle"><ArrowRight /></span>
                </a>
            )}
        </div>
    </section>;
}

export default function Home({ collections, contact, about, email }) {
    return <PortfolioLayout {...{ collections, contact, about, email }}>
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
                        <a className="pill" href="#portfolio">Explore Portfolio</a>
                        <a className="pill outline desktop" href={contact}>Get in Touch</a>
                    </div>
                </div>
                <a className="scroll desktop" href="#portfolio">Scroll<ArrowDown size={16} /></a>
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
                <a className="pill" href={contact}>Request a Quote</a>
            </section>
        </main>
    </PortfolioLayout>;
}
