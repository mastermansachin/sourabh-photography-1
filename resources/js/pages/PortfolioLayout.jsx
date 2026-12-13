import { useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import '@fontsource/alata/latin-400.css';
import '@fontsource/playfair/latin-500.css';
import '@fontsource/source-code-pro/latin-400.css';
import '../../css/home.css';

function Brand() {
    return <a className="brand" href="/#top">Saurabh<small>Commercial Photography</small></a>;
}

function Header({ light, toggle, collections, about, contact, studio }) {
    const [expanded, setExpanded] = useState(true);
    const menu = useRef(null);
    const links = <>
        <a href={about}>About</a>
        <a href={studio ? '#services' : about + '#services'}>Services</a>
        <a href={contact}>Contact</a>
    </>;

    return <header>
        <div className="wrap bar">
            <Brand />
            <nav aria-label="Primary">
                <a href="/#portfolio">Work</a>
                <a href="/#categories">Categories</a>
                {links}
            </nav>
            <div className="actions">
                <button className="circle" onClick={toggle} aria-label={light ? 'Use dark theme' : 'Use light theme'}>
                    {light ? <Moon /> : <Sun />}
                </button>
                <a className="pill desktop" href={contact}>Book a Shoot</a>
                <button className="mobile circle" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current.showModal()}><Menu /></button>
            </div>
        </div>
        <dialog className="drawer" ref={menu} aria-label="Navigation" onClick={event => { if (event.target.closest('a')) menu.current.close(); }}>
            <div className="bar">
                <Brand />
                <button className="circle" aria-label="Close menu" onClick={() => menu.current.close()}><X /></button>
            </div>
            <nav aria-label="Mobile navigation">
                <a href="/">Home</a>
                <div className="drawer-row">
                    <a href="/#categories">Portfolio</a>
                    <button className="circle" aria-label="Toggle categories" aria-expanded={expanded}
                        aria-controls="drawer-categories" onClick={() => setExpanded(!expanded)}><ChevronDown /></button>
                </div>
                <div id="drawer-categories" hidden={!expanded}>
                    {collections.map(item => <a key={item.title} href={item.project ?? item.url}>{item.title}</a>)}
                </div>
                {links}
            </nav>
            <div className="drawer-row appearance">
                Appearance
                <div role="group" aria-label="Color theme">
                    <button aria-pressed={!light} onClick={() => light && toggle()}><Moon size={15} /> Dark</button>
                    <button aria-pressed={light} onClick={() => !light && toggle()}><Sun size={15} /> Light</button>
                </div>
            </div>
            <a className="pill" href={contact}>Book a Shoot</a>
        </dialog>
    </header>;
}

export default function PortfolioLayout({ children, studio = false }) {
    const { collections, contact, about, email } = usePage().props;
    const [light, setLight] = useState(() => localStorage.getItem('theme') === 'light');
    function toggle() {
        localStorage.setItem('theme', light ? 'dark' : 'light');
        setLight(!light);
    }

    return <div id="top" className={light ? 'light' : ''}>
        <Header studio={studio} about={studio ? '#bio' : about} contact={studio ? '#inquiry' : contact}
            {...{ collections, light, toggle }} />
        {children}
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
                            {collections.slice(0, 6).map(item => <a key={item.title} href={item.project ?? item.url}>{item.title}</a>)}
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
            <a href="/#portfolio">Portfolio</a>
            <a className="pill" href={studio ? '#inquiry' : contact}>Book a Shoot</a>
        </nav>
    </div>;
}
