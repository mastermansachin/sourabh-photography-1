import { Button } from '../components/Actions';
export default function InquiryForm({ form, collections, today, status, contact }) {
    const errors = { ...form.errors, reply: form.errors.email || form.errors.phone };
    function field(name) {
        return {
            name, id: name, value: form.data[name],
            onChange: event => form.setData(name, event.target.value),
            'aria-invalid': !!errors[name],
            'aria-describedby': errors[name] ? name + '-error' : undefined,
        };
    }

    function error(name) {
        return errors[name] && <span id={name + '-error'} role="alert">{errors[name]}</span>;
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
            onError: () => requestAnimationFrame(() => document.querySelector('#booking-form [aria-invalid=true]')?.focus()),
        });
    }

    return <form id="booking-form" onSubmit={submit}>
        <div>
            <label htmlFor="name">Full Name</label>
            <input {...field('name')} autoComplete="name" placeholder="Aarav Mehta" required maxLength={120} />
            {error('name')}
        </div>
        <div>
            <label htmlFor="reply">Email / Phone</label>
            <input {...field('reply')} autoCapitalize="none" placeholder="aarav@company.com" required maxLength={190} />
            {error('reply')}
        </div>
        <div>
            <label htmlFor="project_type">Photography Category</label>
            <select {...field('project_type')}>
                {collections.map(({ title }) => <option key={title} value={title}>
                    {title === 'School & College' ? title + ' Photography' : title}
                </option>)}
            </select>
            {error('project_type')}
        </div>
        <div>
            <label htmlFor="shoot_date">Estimated Shoot Date</label>
            <input {...field('shoot_date')} type="date" min={today} />
            {error('shoot_date')}
        </div>
        <div className="brief">
            <label htmlFor="message">Project Brief</label>
            <textarea {...field('message')} required rows={4} maxLength={5000}
                placeholder="Tell us about your scope, shoot location, and usage requirements..." />
            {error('message')}
        </div>
        <div className="send">
            <Button type="submit" busy={form.processing}>
                {form.processing ? 'Sending…' : 'Send Inquiry'}
            </Button>
            {status && !form.isDirty && <p role="status">{status}</p>}
        </div>
    </form>;
}
