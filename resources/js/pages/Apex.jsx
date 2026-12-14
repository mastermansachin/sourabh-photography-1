import { SiteLink } from '../components/Actions';
import { Head } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import PortfolioLayout from './PortfolioLayout';
import '../../css/apex.css';

function Plate({ photo, number }) {
    return <figure>
        <div>
            <picture>
                <source media="(max-width: 760px)" srcSet={photo.preview} />
                <img src={photo.image} alt={photo.title} loading="lazy" />
            </picture>
        </div>
        <figcaption>{String(number).padStart(2, '0')} — {photo.title}.</figcaption>
    </figure>;
}

export default function Apex({ study, category, hero, photos, nextProject }) {
    const categoryName = category === 'Industrial' ? 'Industrial Photography' : category;
    const groups = [];
    for (let i = 1; i < photos.length; i += 2) {
        const pair = photos.slice(i, i + 2);
        groups.push(<div key={i} className={pair.length === 1 ? undefined : i % 4 === 1 ? 'project-pair' : 'project-split'}>
            {pair.map((photo, offset) => <Plate key={photo.image} photo={photo} number={i + offset + 1} />)}
        </div>);
    }
    return <PortfolioLayout>
        <Head title={study.title + ' · Saurabh Photography'} />
        <main className="apex">
            <section className="apex-hero">
                <picture>
                    <source media="(max-width: 760px)" srcSet={hero.preview} />
                    <img src={hero.image} alt={hero.title} fetchPriority="high" />
                </picture>
                <div className="wrap">
                    <p>Case Study — {categoryName}</p>
                    <h1>{study.title}</h1>
                </div>
            </section>
            <section className="project-meta" aria-label="Project metadata">
                <dl className="wrap">
                    <div><dt>Client</dt><dd>{study.client}</dd></div>
                    <div><dt>Category</dt><dd>{categoryName}</dd></div>
                    <div><dt>Deliverables</dt><dd>{study.deliverables}</dd></div>
                    <div><dt>Location</dt><dd>{study.location}</dd></div>
                </dl>
            </section>
            <div className="wrap story">
                <div className="project-text">
                    <section>
                        <h2>The Brief</h2>
                        <p>{study.brief}</p>
                    </section>
                    <section>
                        <h2>Lighting &amp; <span className="desktop">Creative </span>Approach</h2>
                        <p>{study.approach}</p>
                    </section>
                </div>
                {photos.length > 0 && <Plate photo={photos[0]} number={1} />}
                {groups}
                <SiteLink href={'/gallery?category=' + encodeURIComponent(category)}>View {category} gallery →</SiteLink>
                {nextProject && <SiteLink variant="plain" className="next-project" href={nextProject.url}>
                    <img src={nextProject.image} alt="" loading="lazy" />
                    <div>
                        <small>Next Project</small>
                        <h2>{nextProject.title}</h2>
                    </div>
                    <span className="circle"><ArrowRight /></span>
                </SiteLink>}
            </div>
        </main>
    </PortfolioLayout>;
}
