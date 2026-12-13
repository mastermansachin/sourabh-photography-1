import { Head, useForm } from '@inertiajs/react';
import PortfolioLayout from './PortfolioLayout';
import '../../css/studio.css';

export default function Contact({ email, phone, location, contact, collections, status }) {
    const form = useForm({ name: '', email: '', phone: '', project_type: '', message: '' });
    function field(name) {
        return {
            name, value: form.data[name],
            onChange: event => form.setData(name, event.target.value),
            'aria-invalid': !!form.errors[name],
        };
    }
    function submit(event) {
        event.preventDefault();
        form.post(contact, { onSuccess: () => form.reset() });
    }

    return <PortfolioLayout>
        <Head title="Contact · Saurabh Photography" />
        <main className="wrap studio studio-split">
            <div>
                <h1>Let’s work together</h1>
                <p>Tell me about your project and I’ll reply with availability and a quote.</p>
                <a href={'mailto:' + email}>{email}</a>
                {phone && <p>{phone}</p>}
                <p>Based in {location}</p>
            </div>
            <form onSubmit={submit}>
                {status && !form.isDirty && <p role="status">{status}</p>}
                <label>Name<input {...field('name')} required maxLength={120} /></label>
                <label>Email<input {...field('email')} required type="email" maxLength={190} /></label>
                <label>Phone (optional)<input {...field('phone')} type="tel" maxLength={40} /></label>
                <label>Type of shoot
                    <select {...field('project_type')}>
                        <option value="">Choose one</option>
                        {collections.map(item => <option key={item.title}>{item.title}</option>)}
                        <option>Other</option>
                    </select>
                </label>
                <label>Message<textarea {...field('message')} required rows={5} maxLength={5000} /></label>
                {Object.entries(form.errors).map(([name, error]) => <p key={name} role="alert">{error}</p>)}
                <button className="pill" disabled={form.processing}>Send message</button>
            </form>
        </main>
    </PortfolioLayout>;
}
