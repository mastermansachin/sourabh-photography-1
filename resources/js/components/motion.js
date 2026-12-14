import { useLayoutEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';

const reducedMotion = '(prefers-reduced-motion: reduce)';

export function usePlayback(root) {
    const [visible, show] = useState(false);
    const [reduced, reduce] = useState(() => matchMedia(reducedMotion).matches);
    useLayoutEffect(() => {
        if (!root.current) return;
        const preference = matchMedia(reducedMotion);
        let intersecting = true;
        const sync = () => {
            show(intersecting && !document.hidden);
            reduce(preference.matches);
        };
        const observer = new IntersectionObserver(([entry]) => {
            intersecting = entry.isIntersecting;
            sync();
        });
        observer.observe(root.current);
        document.addEventListener('visibilitychange', sync);
        preference.addEventListener('change', sync);
        return () => {
            observer.disconnect();
            document.removeEventListener('visibilitychange', sync);
            preference.removeEventListener('change', sync);
        };
    }, [root]);
    return {visible, reduced};
}

function useSmoothScroll() {
    useLayoutEffect(() => {
        const eligible = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
        let lenis;
        let disposed = false;
        async function sync() {
            lenis?.destroy();
            lenis = null;
            if (!eligible.matches) return;
            const module = await import('lenis').catch(() => null);
            if (!module || disposed || lenis || !eligible.matches) return;
            lenis = new module.default({
                autoRaf: true, lerp: .085, wheelMultiplier: .9, syncTouch: false, smoothWheel: true,
                stopInertiaOnNavigate: true, anchors: true,
                prevent: node => node.matches('dialog, textarea, select, .switcher, #categories, [data-lenis-prevent]'),
            });
        }
        const reset = () => lenis?.reset();
        const removeStart = router.on('start', reset);
        const removeNavigate = router.on('navigate', reset);
        window.addEventListener('popstate', reset);
        const dialogs = new MutationObserver(reset);
        dialogs.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
        eligible.addEventListener('change', sync);
        sync();
        return () => {
            disposed = true;
            lenis?.destroy();
            dialogs.disconnect();
            removeStart();
            removeNavigate();
            window.removeEventListener('popstate', reset);
            eligible.removeEventListener('change', sync);
        };
    }, []);
}

export function usePageMotion() {
    const root = useRef(null);
    useSmoothScroll();
    useLayoutEffect(() => {
        const page = root.current;
        const header = page.querySelector('header');
        const preference = matchMedia(reducedMotion);
        let last = window.scrollY;
        let travel = 0;
        let manualUntil = 0;
        function markInput(event) {
            if (event.target.closest?.('input,select,textarea,dialog')) return;
            if (event.type === 'keydown' && event.target.closest('button,a')) return;
            if (event.type === 'keydown' && !['PageDown','ArrowDown','End',' '].includes(event.key)) return;
            if (event.type === 'pointerdown' && event.clientX < document.documentElement.clientWidth) return;
            manualUntil = performance.now() + 1200;
        }
        const inputs = ['wheel','touchmove','keydown','pointerdown'];
        inputs.forEach(type => window.addEventListener(type,markInput,{passive:true}));
        function syncHeader() {
            const y = Math.max(0, window.scrollY);
            const delta = y - last;
            last = y;
            travel = travel * delta < 0 ? delta : travel + delta;
            header.classList.toggle('scrolled', y > 40);
            if (y <= 120 || travel <= -12 || preference.matches || header.matches(':focus-within, :has(dialog[open])')) {
                header.classList.remove('folded');
            } else if (travel >= 24 && performance.now() < manualUntil) {
                header.classList.add('folded');
            }
            if (y <= 600 || travel <= -12) page.classList.remove('show-top');
            else if (travel >= 24) page.classList.add('show-top');
        }
        syncHeader();
        header.addEventListener('focusin', syncHeader);
        window.addEventListener('scroll', syncHeader, { passive: true });
        const targets = '.intro, #categories, #portfolio .card, .stats, #contact, .gallery-heading, .masonry figure, .story > *, .studio-portrait, #bio > div, .service-heading, .service-list article, #inquiry, footer';
        const observer = new IntersectionObserver(entries => {
            let stagger = 0;
            for (const { target, isIntersecting } of entries) {
                if (!isIntersecting) continue;
                observer.unobserve(target);
                if (target.matches('.card, figure, article')) {
                    target.style.setProperty('--delay', Math.min(stagger++, 4) * 80 + 'ms');
                }
                target.classList.replace('reveal-pending', 'reveal-once');
            }
        });
        function observe() {
            page.querySelectorAll(targets).forEach(target => {
                if (preference.matches) target.classList.remove('reveal-pending');
                else if (!target.matches('.reveal-once,.reveal-pending')) {
                    target.classList.add('reveal-pending');
                    observer.observe(target);
                }
            });
        }
        const updates = new MutationObserver(records => {
            if (records.some(record => record.target.matches?.('.grid,.masonry,.gallery-body,.collection-results,.album'))) observe();
        });
        updates.observe(page,{childList:true,subtree:true});
        observe();
        preference.addEventListener('change', observe);
        preference.addEventListener('change', syncHeader);
        return () => {
            inputs.forEach(type => window.removeEventListener(type,markInput));
            updates.disconnect();
            observer.disconnect();
            header.removeEventListener('focusin', syncHeader);
            window.removeEventListener('scroll', syncHeader);
            preference.removeEventListener('change', observe);
            preference.removeEventListener('change', syncHeader);
        };
    }, []);
    return root;
}

// Measure the two chips only on selection, so wrapped and scrolled rows work alike.
export function useFilterMotion(value) {
    const group = useRef(null);
    const previous = useRef(null);
    useLayoutEffect(() => {
        const active = group.current.querySelector('[aria-pressed=true], [aria-current=page]');
        const last = previous.current;
        previous.current = active;
        if (!last || !active || last === active || window.matchMedia(reducedMotion).matches) return;
        const from = last.getBoundingClientRect();
        const to = active.getBoundingClientRect();
        active.style.setProperty('--slide-x', from.left - to.left + 'px');
        active.style.setProperty('--slide-y', from.top - to.top + 'px');
        active.style.setProperty('--slide-width', from.width / to.width);
        active.classList.add('sliding');
        const finish = () => active.classList.remove('sliding');
        active.addEventListener('animationend', finish, { once: true });
        active.addEventListener('animationcancel', finish, { once: true });
        return () => {
            active.removeEventListener('animationend', finish);
            active.removeEventListener('animationcancel', finish);
            finish();
        };
    }, [value]);
    return group;
}
