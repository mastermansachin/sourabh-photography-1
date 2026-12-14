import { useEffect } from 'react';
import { Button } from '../components/Actions';
import { DateField, SelectField, TextField } from '../components/Fields';

export default function InquiryForm({ form, collections, today, status, contact }) {
    const errors = { ...form.errors, reply: form.errors.email || form.errors.phone };
    useEffect(() => {
        if (form.hasErrors) {
            document.querySelector('#booking-form [aria-invalid=true]')?.focus();
        }
    }, [form.hasErrors, form.errors]);

    function field(name, label) {
        return {
            name, label, error: errors[name], value: form.data[name],
            onChange: event => form.setData(name, event.target.value),
        };
    }

    function submit(event) {
        event.preventDefault();
        form.transform(({ reply, ...data }) => {
            const value = reply.trim();
            return { ...data, ...(value.includes('@') ? { email: value } : { phone: value }) };
        });
        form.post(contact, {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    }

    return <form id="booking-form" onSubmit={submit}>
        <TextField {...field('name', 'Full Name')} autoComplete="name" placeholder="Aarav Mehta" required maxLength={120} />
        <TextField {...field('reply', 'Email / Phone')} autoCapitalize="none" placeholder="aarav@company.com" required maxLength={190} />
        <SelectField {...field('project_type', 'Photography Category')}>
            {collections.map(({ title }) => <option key={title} value={title}>{title}</option>)}
        </SelectField>
        <DateField name="shoot_date" label="Estimated Shoot Date" min={today} value={form.data.shoot_date}
            error={errors.shoot_date} onValueChange={date => form.setData('shoot_date', date)} />
        <TextField {...field('message', 'Project Brief')} className="brief" multiline required rows={4} maxLength={5000}
            placeholder="Tell us about your scope, shoot location, and usage requirements..." />
        <div className="send">
            <Button type="submit" busy={form.processing}>
                {form.processing ? 'Sending…' : 'Send Inquiry'}
            </Button>
            {status && !form.isDirty && <p role="status">{status}</p>}
        </div>
    </form>;
}
