import { Link } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';

const styles = {
    primary: 'pill',
    secondary: 'pill outline',
    icon: 'circle',
    filter: 'filter-chip',
    text: 'text-link',
    plain: '',
};

function classes(variant, className) {
    return [styles[variant], className].filter(Boolean).join(' ') || undefined;
}

export function Button({ variant = 'primary', className, type = 'button', busy, disabled, children, ...props }) {
    return <button {...props} type={type} className={classes(variant, className)}
        disabled={disabled || busy} aria-busy={busy || undefined}>
        {busy && <LoaderCircle aria-hidden="true" className="spinner" size={17} />}
        {children}
    </button>;
}

export function IconButton({ label, ...props }) {
    return <Button {...props} variant="icon" aria-label={label} />;
}

export function SiteLink({ variant = 'text', className, inertia, href, ...props }) {
    const url = new URL(href, window.location.href);
    const samePageAnchor = url.hash && url.pathname === location.pathname && url.search === location.search;
    const internal = url.origin === window.location.origin && !samePageAnchor;
    const Element = (inertia ?? internal) ? Link : 'a';
    return <Element href={href} {...props} className={classes(variant, className)} />;
}
