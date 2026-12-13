import { ChevronDown } from 'lucide-react';
import Calendar from './Calendar';

function Field({ label, name, error, className = '', children }) {
    return <div className={'field ' + className}>
        <label htmlFor={name}>{label}</label>
        <div className="field-box">
            {children({
                name, id: name, className: 'control',
                'aria-invalid': !!error,
                'aria-describedby': error ? name + '-error' : undefined,
            })}
        </div>
        {error && <span id={name + '-error'} role="alert">{error}</span>}
    </div>;
}

export function TextField({ name, label, error, className, multiline, ...props }) {
    const Element = multiline ? 'textarea' : 'input';
    return <Field {...{ name, label, error, className }}>
        {control => <Element {...control} {...props} />}
    </Field>;
}

export function SelectField({ name, label, error, children, ...props }) {
    return <Field {...{ name, label, error }}>
        {control => <>
            <select {...control} {...props}>{children}</select>
            <ChevronDown className="select-icon" aria-hidden="true" size={18} />
        </>}
    </Field>;
}

export function DateField({ name, label, error, value, onValueChange, min, disabled }) {
    return <Field {...{ name, label, error }}>
        {control => <>
            <input {...control} type="date" min={min} disabled={disabled} value={value}
                onChange={event => onValueChange(event.target.value)} />
            <Calendar {...{ label, min, value, disabled, onValueChange }} />
        </>}
    </Field>;
}
