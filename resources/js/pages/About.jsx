import StudioContact from '../components/StudioContact';
import { SiteLink } from '../components/Actions';
import { Head, useForm } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { ArrowRight, BriefcaseBusiness, Building2, Camera, Clock3, GraduationCap } from 'lucide-react';
import PortfolioLayout from './PortfolioLayout';
import InquiryForm from './InquiryForm';
import '../../css/studio.css';

const icons = [BriefcaseBusiness, Camera, Building2, GraduationCap];

function Biography({ clients, biography }) {
    return <section id="bio" className="studio-split">
        <img className="studio-portrait" src={biography.images.portrait} alt={biography.image_alt} />
        <div>
            <span className="eyebrow">01 // About the Studio</span>
            <h1>{biography.heading}</h1>
            <p>{biography.bio}{biography.extra && <span className="desktop"> {biography.extra}</span>}</p>
            {clients.length > 0 && <div className="collaborations">
                <small>Clients &amp; Collaborations</small>
                <ul>{clients.map(client => <li key={client}>{client}</li>)}</ul>
            </div>}
        </div>
    </section>;
}

function Services({ services, inquire }) {
    return <section id="services">
        <div className="service-heading">
            <div><span className="folio-label">02 // Expertise</span><h2>Commercial Services</h2></div>
            <p>Tailored production packages for brands, leadership teams, and institutions.</p>
        </div>
        <div className="service-list">
            {services.map((service, index) => {
                const Icon = icons[index % icons.length];
                return <article key={service.title}>
                    <Icon size={27} strokeWidth={1.5} aria-hidden="true" />
                    <h3>{service.title}</h3>
                    <ul>{service.categories.map(category => <li key={category}>
                        <SiteLink href="#booking-form" onClick={() => inquire(category)}>{category}</SiteLink>
                    </li>)}</ul>
                    <SiteLink href="#booking-form" onClick={() => inquire(service.categories[0])}>
                        Inquire <ArrowRight size={17} aria-hidden="true" />
                    </SiteLink>
                </article>;
            })}
        </div>
    </section>;
}

export default function About({ biography, hours, clients, services, email, startAtInquiry, today, status, contact }) {
    const categories = services.flatMap(service => service.categories);
    const form = useForm({ name: '', reply: '', project_type: categories[0], shoot_date: '', message: '' });
    const inquiry = useRef(null);

    useEffect(() => {
        if (startAtInquiry && !window.location.hash) {
            inquiry.current.scrollIntoView({ behavior: 'instant' });
        }
    }, [startAtInquiry]);

    return <PortfolioLayout studio>
        <Head title="About & Contact · Saurabh Photography" />
        <main className="wrap studio">
            <Biography clients={clients} biography={biography} />
            <Services services={services} inquire={category => form.setData('project_type', category)} />
            <section id="inquiry" className="studio-split" ref={inquiry}>
                <div>
                    <span className="eyebrow">03 // Booking &amp; Commissions</span>
                    <h2>Start a Conversation</h2>
                    <p>Share your project timeline, shoot location, and deliverables. Custom day rates<span className="desktop"> and estimates for projects spanning multiple categories</span> are prepared within one business day.</p>
                    <span className="response-time"><Clock3 size={16} /> Typically replies within 24 hours</span>
                    <div className="studio-info">
                        <small>Direct Email</small>
                        <SiteLink href={'mailto:' + email}>{email}</SiteLink>
                        <StudioContact labels />
                        <small>Studio Hours</small>
                        <span>{hours}</span>
                    </div>
                </div>
                <InquiryForm {...{ form, categories, today, status, contact }} />
            </section>
        </main>
    </PortfolioLayout>;
}
