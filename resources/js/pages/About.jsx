import { SiteLink } from '../components/Actions';
import { Head, useForm } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Building2, Camera, Clock3, GraduationCap } from 'lucide-react';
import PortfolioLayout from './PortfolioLayout';
import InquiryForm from './InquiryForm';
import '../../css/studio.css';

const icons = [BriefcaseBusiness, Camera, Building2, GraduationCap];

function Biography({ clients }) {
    return <section id="bio" className="studio-split">
        <img className="studio-portrait" src="/images/portfolio/fashion-2.webp" alt="Monochrome editorial portrait in directional light" />
        <div>
            <span className="eyebrow">About the Studio</span>
            <h1>Crafting Intentional Commercial Imagery</h1>
            <p>Over the past decade, Saurabh has built a commercial practice around sculptural light, calm direction, and architectural precision. His work spans executive portraits, industrial facilities, fine art still lifes, and institutional campuses.<span className="desktop"> Saurabh oversees each commission from the first lighting setup through tethered capture, colour correction, and final retouching.</span></p>
            <div className="collaborations">
                <small>Clients &amp; Collaborations</small>
                <ul>{clients.map(client => <li key={client}>{client}</li>)}</ul>
            </div>
        </div>
    </section>;
}

function Services({ services, inquire }) {
    return <section id="services">
        <div className="service-heading">
            <h2>Commercial Services</h2>
            <p>Tailored production packages for brands, leadership teams, and institutions.</p>
        </div>
        <div className="service-list">
            {services.map((service, index) => {
                const Icon = icons[index];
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

export default function About({ clients, services, email, phone, address, directions, startAtInquiry, today, status, contact }) {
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
            <Biography clients={clients} />
            <Services services={services} inquire={category => form.setData('project_type', category)} />
            <section id="inquiry" className="studio-split" ref={inquiry}>
                <div>
                    <span className="eyebrow">Booking &amp; Commissions</span>
                    <h2>Start a Conversation</h2>
                    <p>Share your project timeline, shoot location, and deliverables. Custom day rates<span className="desktop"> and estimates for projects spanning multiple categories</span> are prepared within one business day.</p>
                    <span className="response-time"><Clock3 size={16} /> Typically replies within 24 hours</span>
                    <div className="studio-info">
                        <small>Direct Email</small>
                        <SiteLink href={'mailto:' + email}>{email}</SiteLink>
                        {phone && <>
                            <small>Phone</small>
                            <SiteLink href={'tel:' + phone.replace(/\s/g, '').replace(/^0(?=\d{10}$)/, '+91')}>{phone}</SiteLink>
                        </>}
                        <small>Studio Address</small>
                        <address>
                            {address}
                            <SiteLink href={directions} target="_blank" rel="noopener noreferrer">
                                Get directions <ArrowUpRight size={16} aria-hidden="true" />
                            </SiteLink>
                        </address>
                        <small>Studio Hours</small>
                        <span>Mon – Sat, 09:00 – 19:00 IST</span>
                    </div>
                </div>
                <InquiryForm {...{ form, categories, today, status, contact }} />
            </section>
        </main>
    </PortfolioLayout>;
}
