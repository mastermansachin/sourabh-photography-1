import PortfolioCursor from '../components/PortfolioCursor';
import StudioContact from '../components/StudioContact';
import { Button, IconButton, SiteLink } from '../components/Actions';
import { useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { ArrowUp, ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import '@fontsource/alata/latin-400.css';
import '@fontsource/playfair/latin-500.css';
import '@fontsource/source-code-pro/latin-400.css';
import '../../css/controls.css';
import '../../css/home.css';
import '../../css/motion.css';
import '../../css/cinema.css';
import { usePageMotion } from '../components/motion';

function Brand() {
    return <SiteLink variant="plain" className="brand" href="/#top">Saurabh<small>Commercial Photography</small></SiteLink>;
}

function Header({ light, toggle, collections, about, contact, studio }) {
    const { component } = usePage();
    const home = <SiteLink href="/" aria-current={component === 'Home' ? 'page' : undefined}>Home</SiteLink>;
    const [expanded, setExpanded] = useState(true);
    const menu = useRef(null);
    const links = <>
        <SiteLink href={about}>About</SiteLink>
        <SiteLink href={studio ? '#services' : about + '#services'}>Services</SiteLink>
        <SiteLink href={contact}>Contact</SiteLink>
    </>;

    return <header>
        <div className="wrap bar">
            <Brand />
            <nav aria-label="Primary">
                {home}
                <SiteLink href="/#portfolio">Work</SiteLink>
                <SiteLink href="/#categories">Categories</SiteLink>
                {links}
            </nav>
            <div className="actions">
                <IconButton onClick={toggle} label={light ? 'Use dark theme' : 'Use light theme'}>
                    {light ? <Moon /> : <Sun />}
                </IconButton>
                <SiteLink variant="primary" className="desktop" href={contact}>Book a Shoot</SiteLink>
                <IconButton className="mobile" label="Open menu" aria-haspopup="dialog" onClick={() => menu.current.showModal()}><Menu /></IconButton>
            </div>
        </div>
        <dialog className="drawer" ref={menu} aria-label="Navigation" onClick={event => { if (event.target.closest('a')) menu.current.close(); }}>
            <div className="bar">
                <Brand />
                <IconButton label="Close menu" onClick={() => menu.current.close()}><X /></IconButton>
            </div>
            <nav aria-label="Mobile navigation">
                {home}
                <div className="drawer-row">
                    <SiteLink href="/#categories">Portfolio</SiteLink>
                    <IconButton label="Toggle categories" aria-expanded={expanded}
                        aria-controls="drawer-categories" onClick={() => setExpanded(!expanded)}><ChevronDown /></IconButton>
                </div>
                <div id="drawer-categories" hidden={!expanded}>
                    {collections.map(item => <SiteLink key={item.title} href={item.project ?? item.url}>{item.title}</SiteLink>)}
                </div>
                {links}
            </nav>
            <div className="drawer-row appearance">
                Appearance
                <div role="group" aria-label="Color theme">
                    <Button variant="plain" aria-pressed={!light} onClick={() => light && toggle()}><Moon size={15} /> Dark</Button>
                    <Button variant="plain" aria-pressed={light} onClick={() => !light && toggle()}><Sun size={15} /> Light</Button>
                </div>
            </div>
            <SiteLink variant="primary" href={contact}>Book a Shoot</SiteLink>
        </dialog>
    </header>;
}

export default function PortfolioLayout({ children, studio = false }) {
    const { collections, contact, about, footer } = usePage().props;
    const root = usePageMotion();
    const [light, setLight] = useState(() => localStorage.getItem('theme') === 'light');
    function toggle() {
        localStorage.setItem('theme', light ? 'dark' : 'light');
        setLight(!light);
    }

    return <div ref={root} id="top" className={light ? 'light' : ''}>
        <Header studio={studio} about={studio ? '#bio' : about} contact={studio ? '#inquiry' : contact}
            {...{ collections, light, toggle }} />
        {children}
        <PortfolioCursor />
        <SiteLink href="#top" aria-label="Back to top" variant="plain" className="to-top"><ArrowUp size={19}/></SiteLink>
        <footer>
            <div className="wrap">
                <div className="columns">
                    <div>
                        <Brand />
                        <p>{footer}</p>
                    </div>
                    <div className="desktop">
                        <h3>Collections</h3>
                        <div className="links">
                            {collections.slice(0, 6).map(item => <SiteLink key={item.title} href={item.project ?? item.url}>{item.title}</SiteLink>)}
                        </div>
                    </div>
                    <div className="footer-contact">
                        <h3>Connect</h3>
                        <StudioContact />
                    </div>
                </div>
                <small>© {new Date().getFullYear()} Commercial Photography by Saurabh.</small>
            </div>
        </footer>
        <nav className="mobile quick" aria-label="Quick navigation">
            <SiteLink href="/#portfolio">Portfolio</SiteLink>
            <SiteLink variant="primary" href={studio ? '#inquiry' : contact}>Book a Shoot</SiteLink>
        </nav>
    </div>;
}
