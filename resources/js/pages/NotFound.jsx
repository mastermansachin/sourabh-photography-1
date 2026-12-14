import { Head } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { SiteLink } from '../components/Actions';
import PortfolioLayout from './PortfolioLayout';

export default function NotFound() {
    return <PortfolioLayout>
        <Head title="404 · Page not found">
            <meta name="robots" content="noindex" />
        </Head>
        <main>
            <section className="hero missing-page">
                <img src="/images/portfolio/fashion-2.webp" alt="" />
                <div className="wrap">
                    <span>404</span>
                    <h1>Page not found</h1>
                    <p>This page may have moved or the link may be incomplete.</p>
                    <div className="actions">
                        <SiteLink variant="primary" href="/#portfolio">View portfolio <ArrowRight size={17} /></SiteLink>
                        <SiteLink href="/">Back to home</SiteLink>
                    </div>
                </div>
            </section>
        </main>
    </PortfolioLayout>;
}
