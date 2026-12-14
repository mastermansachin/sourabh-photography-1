import { useLayoutEffect, useRef } from 'react';

const reducedMotion = '(prefers-reduced-motion: reduce)';

export function usePageMotion() {
    const root = useRef(null);
    useLayoutEffect(() => {
        const page = root.current;
        const header = page.querySelector('header');
        const syncHeader = () => header.classList.toggle('scrolled', window.scrollY > 40);
        syncHeader();
        window.addEventListener('scroll', syncHeader, { passive: true });

        const preference = window.matchMedia(reducedMotion);
        const targets = page.querySelectorAll(
            'main > section:not(#portfolio), #portfolio .intro, #categories, #portfolio .card, ' +
            '.gallery-heading, .masonry, .story > *, footer'
        );
        if (!('IntersectionObserver' in window)) {
            return () => window.removeEventListener('scroll', syncHeader);
        }
        const observer = new IntersectionObserver(entries => {
            let stagger = 0;
            for (const { target, isIntersecting } of entries) {
                if (!isIntersecting) continue;
                observer.unobserve(target);
                if (target.matches('.card')) {
                    target.style.setProperty('--delay', stagger++ * 60 + 'ms');
                }
                target.classList.replace('reveal-pending', 'reveal-once');
            }
        });

        function stopReveals() {
            observer.disconnect();
            targets.forEach(target => target.classList.remove('reveal-pending', 'reveal-once'));
        }
        if (!preference.matches) {
            targets.forEach(target => {
                target.classList.add('reveal-pending');
                observer.observe(target);
            });
        }
        preference.addEventListener('change', stopReveals);
        return () => {
            stopReveals();
            window.removeEventListener('scroll', syncHeader);
            preference.removeEventListener('change', stopReveals);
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
