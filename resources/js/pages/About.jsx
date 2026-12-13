import { Head } from '@inertiajs/react';
import PortfolioLayout from './PortfolioLayout';
import '../../css/studio.css';

export default function About({ services, contact }) {
    return <PortfolioLayout>
        <Head title="About · Saurabh Photography" />
        <main className="wrap studio">
            <div className="studio-split">
                <img src="/images/portfolio/business-portraits-7.webp" alt="A team at work in a corporate office" />
                <div>
                    <h1>Hi, I’m Saurabh.</h1>
                    <p>I’m a commercial photographer helping brands, restaurants and businesses tell their story through images that feel natural.</p>
                    <p>From studio product shoots to on-location campaigns, I handle planning, lighting, shooting and retouching for print and digital use.</p>
                    <a className="pill" href={contact}>Work with me</a>
                </div>
            </div>
            <section id="services">
                <h2>Services</h2>
                <div className="grid">
                    {services.map(service => <article key={service.title}>
                        <h3>{service.title}</h3>
                        <p>{service.text}</p>
                    </article>)}
                </div>
            </section>
        </main>
    </PortfolioLayout>;
}
