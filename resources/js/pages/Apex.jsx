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

export default function Apex({ hero, photos, nextProject }) {
    return <PortfolioLayout>
        <Head title="Apex Manufacturing · Saurabh Photography" />
        <main className="apex">
            <section className="apex-hero">
                <picture>
                    <source media="(max-width: 760px)" srcSet={hero.preview} />
                    <img src={hero.image} alt={hero.title} fetchPriority="high" />
                </picture>
                <div className="wrap">
                    <p>Case Study — Industrial<span className="desktop"> Photography</span></p>
                    <h1>Apex Manufacturing</h1>
                </div>
            </section>
            <section className="project-meta" aria-label="Project metadata">
                <dl className="wrap">
                    <div><dt>Client</dt><dd>Apex Manufacturing</dd></div>
                    <div><dt>Category</dt><dd>Industrial Photography</dd></div>
                    <div><dt>Deliverables</dt><dd>25 Retouched Stills<span className="desktop"> + Brand Licensing</span></dd></div>
                    <div><dt>Location</dt><dd>NCR Studio &amp; On-Site</dd></div>
                </dl>
            </section>
            <div className="wrap story">
                <div className="project-text">
                    <section>
                        <h2>The Brief</h2>
                        <p>Apex Manufacturing needed a library of photographs for its global investor roadshow and the launch of its flagship facility. The images had to show how the production line works<span className="desktop">, from the scale of the assembly floor to the finish on a single machined part</span>.</p>
                    </section>
                    <section>
                        <h2>Lighting &amp; <span className="desktop">Creative </span>Approach</h2>
                        <p>During night-shift changes, we blocked the overhead sodium lights to control reflections on brushed steel. Directional strobes fitted with warm tungsten gels traced the edges of each component<span className="desktop">, keeping fine details visible against deep shadows</span>.</p>
                    </section>
                </div>
                <Plate photo={photos[0]} number={1} />
                <div className="project-pair">
                    <Plate photo={photos[1]} number={2} />
                    <Plate photo={photos[2]} number={3} />
                </div>
                <div className="project-split">
                    <Plate photo={photos[3]} number={4} />
                    <Plate photo={photos[4]} number={5} />
                </div>
                {nextProject && <SiteLink variant="plain" className="next-project" href={nextProject.url}>
                    <img src={nextProject.image} alt="" loading="lazy" />
                    <div>
                        <small>Next Project</small>
                        <h2>{nextProject.title === 'Interiors' ? 'Architectural Interiors — Studio Residence' : nextProject.title}</h2>
                    </div>
                    <span className="circle"><ArrowRight /></span>
                </SiteLink>}
            </div>
        </main>
    </PortfolioLayout>;
}
