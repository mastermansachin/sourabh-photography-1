import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button, IconButton } from './Actions';

const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' });
const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

// Date-only values stay on the same calendar day in every browser time zone.
function iso(date) {
    return date.toISOString().slice(0, 10);
}

export default function Calendar({ label, min, value, disabled, onValueChange }) {
    const dialog = useRef(null);
    const [cursor, setCursor] = useState(min);
    const date = new Date(cursor);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const start = new Date(Date.UTC(year, month, 1));
    const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    function focusDay(day) {
        // Move focus before another keystroke can activate the previous day.
        flushSync(() => setCursor(day));
        dialog.current.querySelector('[tabindex="0"]')?.focus();
    }

    function open() {
        dialog.current.showModal();
        focusDay(value && value >= min && value.length === 10 ? value : min);
    }

    function stepMonth(delta, focus = false) {
        if (delta > 0 && year === 9999 && month === 11) return;
        const last = new Date(Date.UTC(year, month + delta + 1, 0)).getUTCDate();
        const target = iso(new Date(Date.UTC(year, month + delta, Math.min(last, date.getUTCDate()))));
        const next = target < min ? min : target;
        if (focus) focusDay(next);
        else setCursor(next);
    }

    function navigate(event) {
        if (event.key === 'PageUp' || event.key === 'PageDown') {
            event.preventDefault();
            stepMonth(event.key === 'PageUp' ? -1 : 1, true);
        } else if (Object.hasOwn(offsets, event.key)) {
            event.preventDefault();
            const target = iso(new Date(Date.UTC(year, month, date.getUTCDate() + offsets[event.key])));
            if (target.length === 10 && target >= min) focusDay(target);
        }
    }

    function select(day) {
        onValueChange(day);
        dialog.current.close();
    }

    return <>
        <IconButton className="calendar-trigger" label="Open calendar" aria-haspopup="dialog"
            onClick={open} disabled={disabled}><CalendarDays /></IconButton>
        <dialog ref={dialog} className="calendar" aria-label="Choose date" aria-description={label}>
            <div className="calendar-row">
                <span aria-live="polite">{monthFormat.format(start)}</span>
                <IconButton label="Previous month" disabled={iso(start) <= min} onClick={() => stepMonth(-1)}><ChevronLeft /></IconButton>
                <IconButton label="Next month" disabled={year === 9999 && month === 11} onClick={() => stepMonth(1)}><ChevronRight /></IconButton>
                <IconButton label="Close calendar" onClick={() => dialog.current.close()}><X /></IconButton>
            </div>
            <div className="calendar-grid" onKeyDown={navigate}>
                {['Mo','Tu','We','Th','Fr','Sa','Su'].map(day => <span key={day} aria-hidden="true">{day}</span>)}
                {Array.from({ length: days }, (_, index) => {
                    const day = new Date(Date.UTC(year, month, index + 1));
                    const key = iso(day);
                    return <Button variant="plain" key={key} disabled={key < min} aria-pressed={key === value}
                        aria-current={key === min ? 'date' : undefined}
                        tabIndex={key === cursor ? 0 : -1} aria-label={dayFormat.format(day)}
                        style={index === 0 ? { gridColumnStart: (start.getUTCDay() + 6) % 7 + 1 } : undefined}
                        onClick={() => select(key)}>{index + 1}</Button>;
                })}
            </div>
            <div className="calendar-row">
                <Button variant="text" onClick={() => select('')}>Clear</Button>
                <Button variant="primary" onClick={() => select(min)}>Today</Button>
            </div>
        </dialog>
    </>;
}
