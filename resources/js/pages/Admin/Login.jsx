import { useForm } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { Button } from '../../components/Actions';
import { TextField } from '../../components/Fields';

export default function Login({ setup, adminUrl }) {
    const form = useForm({ email: '', password: '', password_confirmation: '', setup_token: '' });
    const title = setup ? 'Create administrator' : 'Studio sign in';
    function field(name, label, type = 'password', autoComplete = 'new-password') {
        return <TextField {...{ name, label, type, autoComplete }} required value={form.data[name]}
            error={form.errors[name]} onChange={event => form.setData(name, event.target.value)} />;
    }
    function submit(event) {
        event.preventDefault();
        form.post(adminUrl + '/login', { onFinish: () => form.reset('password', 'password_confirmation', 'setup_token') });
    }
    return <AdminLayout title={title} login>
        <div className="studio-login">
            <img src="/images/portfolio/fashion-2.webp" alt="" />
            <form onSubmit={submit}>
                <div><small>{setup ? 'First-time setup' : 'Administration'}</small><h1>{title}</h1></div>
                {setup && <p>Enter your private setup code and choose a password of at least 12 characters.</p>}
                {setup && field('setup_token', 'Setup code', 'password', 'off')}
                {field('email', 'Email address', 'email', 'username')}
                {field('password', 'Password', 'password', setup ? 'new-password' : 'current-password')}
                {setup && field('password_confirmation', 'Confirm password')}
                <Button type="submit" busy={form.processing}>{setup ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></Button>
            </form>
        </div>
    </AdminLayout>;
}
