import { useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Menu, Moon, Sun, X } from 'lucide-react';
import '@fontsource/alata/latin-400.css';
import '@fontsource/playfair/latin-500.css';
import '@fontsource/source-code-pro/latin-400.css';
import '../../css/home.css';

function Brand({ onClick }) {
    return <a className="brand" href="#top" onClick={onClick}>Saurabh<small>Commercial Photography</small></a>;
}

function Header({ about, contact, email, light, toggle }) {
    const menu = useRef(null);
    const links = <>
        <a href="#portfolio">Work</a>
        <a href="#categories">Categories</a>
        <a href={about}>About</a>
        <a href={about + '#services'}>Services</a>
        <a href={contact}>Contact</a>
    </>;

    return <header>
        <div className="wrap bar">
            <Brand />
            <nav aria-label="Primary">{links}</nav>
            <div className="actions">
                <button className="circle" onClick={toggle} aria-label={light ? 'Use dark theme' : 'Use light theme'}>
                    {light ? <Moon /> : <Sun />}
                </button>
                <a className="pill desktop" href={contact}>Book a Shoot</a>
                <button className="mobile circle" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current.showModal()}><Menu /></button>
            </div>
        </div>
        <dialog ref={menu} aria-label="Navigation">
            <div className="bar">
                <Brand onClick={() => menu.current.close()} />
                <button className="circle" aria-label="Close menu" onClick={() => menu.current.close()}><X /></button>
            </div>
            <nav onClick={() => menu.current.close()}>{links}</nav>
            <a href={'mailto:' + email}>{email}</a>
        </dialog>
    </header>;
}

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
    const [light, setLight] = useState(() => localStorage.getItem('theme') === 'light');
    function toggle() {
        localStorage.setItem('theme', light ? 'dark' : 'light');
        setLight(!light);
    }

    return <div id="top" className={light ? 'light' : ''}>
        <Header {...{ about, contact, email, light, toggle }} />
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
        <footer>
            <div className="wrap">
                <div className="columns">
                    <div>
                        <Brand />
                        <p>Studio &amp; on-location visual production for brands, executives, architecture, and institutions.</p>
                    </div>
                    <div className="desktop">
                        <h3>Collections</h3>
                        <div className="links">
                            {collections.slice(0, 6).map(item => <a key={item.title} href={item.url}>{item.title}</a>)}
                        </div>
                    </div>
                    <div className="desktop">
                        <h3>Connect</h3>
                        <a href={'mailto:' + email}>{email}</a>
                    </div>
                </div>
                <small>© {new Date().getFullYear()} Commercial Photography by Saurabh.</small>
            </div>
        </footer>
        <nav className="mobile quick" aria-label="Quick navigation">
            <a href="#portfolio">Portfolio</a>
            <a className="pill" href={contact}>Book a Shoot</a>
        </nav>
    </div>;
}
