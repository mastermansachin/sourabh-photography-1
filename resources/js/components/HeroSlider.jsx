import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { Button, IconButton, SiteLink } from './Actions';
import { usePlayback } from './motion';

const number = value => String(value).padStart(2, '0');

export default function HeroSlider({ home, contact }) {
    const root = useRef(null);
    const touch = useRef(null);
    const [slides, setSlides] = useState(home.slides);
    const [current, setCurrent] = useState(slides[0]);
    const [requested, request] = useState(slides[0]);
    const [previous, setPrevious] = useState(null);
    const [paused, pause] = useState(false);
    const [hover, setHover] = useState(false);
    const [focus, setFocus] = useState(false);
    const { visible, reduced } = usePlayback(root);
    const count = slides.length;
    const index = slides.indexOf(current);
    const playing = visible && !paused && !reduced && !hover && !focus;
    const next = slides[(index + 1) % count];

    function move(step) {
        request(last => slides[(slides.indexOf(last) + step + count) % count]);
    }

    useEffect(() => {
        if (!playing || count < 2 || requested !== current) return;
        const timer = setTimeout(() => request(next), 7000);
        return () => clearTimeout(timer);
    }, [playing, count, current, requested, next]);

    useEffect(() => {
        if (count < 2 || !visible) return;
        const target = requested === current ? next : requested;
        const image = new Image();
        let cancelled = false;
        image.src = matchMedia('(max-width:760px)').matches ? target.mobile : target.desktop;
        image.decode().then(() => {
            if (cancelled || requested === current) return;
            setPrevious(reduced ? null : current);
            setCurrent(target);
        }).catch(() => {
            if (cancelled) return;
            setSlides(list => list.filter(item => item !== target));
            request(current);
        });
        return () => { cancelled = true; };
    }, [count, current, requested, next, visible, reduced]);

    useEffect(() => {
        if (!previous) return;
        const timer = setTimeout(() => setPrevious(null), 2150);
        return () => clearTimeout(timer);
    }, [previous, current]);

    function fail(slide) {
        if (slide !== current) return;
        if (count === 1) {
            if (slide.id === 'emergency') return;
            const fallback = {...slide, id:'emergency', ...home.images, alt:home.image_alt, label:'Selected work', caption:null, href:''};
            setSlides([fallback]);
            setCurrent(fallback);
            request(fallback);
            setPrevious(null);
            return;
        }
        const replacement = previous && slides.includes(previous) ? previous : next;
        setSlides(list => list.filter(item => item !== slide));
        setCurrent(replacement);
        request(replacement);
        setPrevious(null);
    }

    return <section ref={root} aria-label="Featured photography" aria-roledescription="carousel"
        className={'hero cinema' + (!visible || paused ? ' resting' : '')}
        onPointerEnter={event => setHover(event.pointerType === 'mouse')} onPointerLeave={() => setHover(false)}
        onFocus={event => setFocus(event.target.matches(':focus-visible'))} onBlur={event => setFocus(event.currentTarget.contains(event.relatedTarget))}
        onKeyDown={event => {
            if (event.key === 'ArrowRight') move(1);
            if (event.key === 'ArrowLeft') move(-1);
        }}
        onTouchStart={event => {touch.current = event.touches.length === 1 ? event.touches[0] : null}}
        onTouchEnd={event => {
            if (!touch.current) return;
            const dx = event.changedTouches[0].clientX - touch.current.clientX;
            const dy = event.changedTouches[0].clientY - touch.current.clientY;
            touch.current = null;
            if (Math.abs(dx) > Math.max(50,Math.abs(dy))) move(dx < 0 ? 1 : -1);
        }}>
        <div className="cinema-stage">
            {[previous,current].filter(Boolean).map(slide => <picture key={slide.id} aria-hidden={slide !== current}
                className={slide !== current ? 'outgoing' : previous ? 'incoming' : ''}
                style={{'--point':slide.x+'% '+slide.y+'%', '--phone':slide.mx+'% '+slide.my+'%'}}>
                <source media="(max-width: 760px)" srcSet={slide.mobile} />
                <img src={slide.desktop} alt={slide.alt} fetchPriority="high" onError={() => fail(slide)} />
            </picture>)}
            <div className="plate-caption" aria-live={playing?'off':'polite'}>
                {previous && <span className="old-caption" aria-hidden="true">{previous.label}</span>}
                <span className="plate-label" key={current.id}>
                    {current.href ? <SiteLink href={current.href}>{current.label} <ArrowUpRight size={16} /></SiteLink> : current.label}
                    {current.caption && <small>{current.caption}</small>}
                </span>
            </div>
        </div>
        <div className="wrap cinema-copy">
            <span aria-hidden="true" className="ghost" key={current.id}>{current.label}</span>
            <div className="sequence" key={'number'+current.id}><b>{number(index+1)}</b> / {number(count)}</div>
            <h1>{home.heading}</h1>
            <p className="desktop">{home.description}</p>
            <p className="mobile">{home.mobile_description || home.description}</p>
            <div className="actions">
                <SiteLink variant="primary" href="#portfolio">Explore Portfolio <ArrowUpRight aria-hidden="true" size={17}/></SiteLink>
                <SiteLink variant="secondary" className="desktop" href={contact}>Get in Touch</SiteLink>
            </div>
        </div>
        <div className="wrap cinema-bar">
            {count>1 && <div className="pagination">{slides.map((slide,i)=>
                <Button key={slide.id} variant="plain" aria-label={'Go to slide '+(i+1)} aria-current={slide===current?'true':undefined} onClick={()=>request(slide)} />)}</div>}
            <SiteLink variant="plain" className="desktop scroll-link" href="#portfolio">Scroll <ArrowDown size={15}/></SiteLink>
            {count>1 && <div className="actions">
                <IconButton label="Previous slide" onClick={()=>move(-1)}><ArrowLeft /></IconButton>
                {!reduced && <IconButton label={paused?'Play slideshow':'Pause slideshow'} onClick={()=>{pause(!paused); if (paused) {setHover(false); setFocus(false);}}}>{paused?<Play />:<Pause />}</IconButton>}
                <IconButton label="Next slide" onClick={()=>move(1)}><ArrowRight /></IconButton>
            </div>}
        </div>
    </section>;
}
