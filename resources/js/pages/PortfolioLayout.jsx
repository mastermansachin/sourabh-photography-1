import { useRef, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import '@fontsource/alata/latin-400.css';
import '@fontsource/playfair/latin-500.css';
import '@fontsource/source-code-pro/latin-400.css';
import '../../css/home.css';

function Brand({ onClick }) {
    return <a className="brand" href="/#top" onClick={onClick}>Saurabh<small>Commercial Photography</small></a>;
}

function Header({ about, contact, email, light, toggle }) {
    const menu = useRef(null);
    const links = <>
        <a href="/#portfolio">Work</a>
        <a href="/#categories">Categories</a>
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

export default function PortfolioLayout({ collections, contact, about, email, children }) {
    const [light, setLight] = useState(() => localStorage.getItem('theme') === 'light');
    function toggle() {
        localStorage.setItem('theme', light ? 'dark' : 'light');
        setLight(!light);
    }

    return <div id="top" className={light ? 'light' : ''}>
        <Header {...{ about, contact, email, light, toggle }} />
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
            <a href="/#portfolio">Portfolio</a>
            <a className="pill" href={contact}>Book a Shoot</a>
        </nav>
    </div>;
}
