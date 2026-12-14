import { useEffect, useRef } from 'react';

export default function PortfolioCursor() {
    const cursor = useRef(null);
    useEffect(() => {
        const node = cursor.current;
        const eligible = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
        let frame;
        function hide() {
            cancelAnimationFrame(frame);
            node.hidden = true;
        }
        function move(event) {
            const {target, clientX, clientY} = event;
            if (!eligible.matches || event.pointerType !== 'mouse' || target.closest('form,dialog,input,textarea,select,[contenteditable]')) return hide();
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                node.hidden = false;
                node.classList.toggle('ring', !!target.closest('.card,.photo'));
                node.style.transform = 'translate3d('+clientX+'px,'+clientY+'px,0)';
            });
        }
        document.addEventListener('pointermove',move);
        document.addEventListener('pointerleave',hide);
        eligible.addEventListener('change',hide);
        return () => {
            hide();
            document.removeEventListener('pointermove',move);
            document.removeEventListener('pointerleave',hide);
            eligible.removeEventListener('change',hide);
        };
    },[]);
    return <span ref={cursor} className="folio-cursor" hidden aria-hidden="true" />;
}
