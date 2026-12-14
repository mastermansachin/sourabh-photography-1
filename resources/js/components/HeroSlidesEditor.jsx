import { useForm } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { preparePhoto } from './PhotoUpload';
import { Button, IconButton } from './Actions';

function usePreview(file, fallback) {
    const [preview, setPreview] = useState();
    useEffect(() => {
        if (!file) return;
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);
    return file ? preview : fallback;
}

function Slide({ row, photos, links, change, preparing }) {
    const desktop = usePreview(row.source === 'upload' ? row.desktopFile : null, row.source === 'home' ? row.originalDesktop :
        row.source === 'upload' ? row.uploadPreview : photos[row.source]?.preview);
    const mobile = usePreview(row.mobileFile, !row.resetMobile && row.customMobile ? row.mobile :
        row.source === 'home' ? row.originalMobile : desktop);
    const [error, setError] = useState('');
    async function upload(event, slot) {
        const file = event.target.files[0];
        if (!file) return;
        event.target.value = '';
        setError('');
        preparing(true);
        try {
            change({ [slot + 'File']: await preparePhoto(file), resetMobile: slot === 'mobile' ? false : row.resetMobile });
        } catch (reason) {
            setError(reason.message);
        } finally {
            preparing(false);
        }
    }
    return <div className="slide-fields">
        <label>Photograph<select value={row.source} onChange={event => {
            const source = event.target.value;
            change({ source, alt: photos[source]?.label ?? row.alt });
        }}>
            <option value="home">Homepage image pair</option><option value="upload">Custom upload</option>
            {row.source.startsWith('photo:') && !photos[row.source] && <option value={row.source}>Unavailable — select another photo</option>}
            {Object.entries(photos).map(([id, photo]) => <option key={id} value={id}>{photo.label}</option>)}
        </select></label>
        <div className="slide-crops">
            {['desktop','mobile'].map((slot, i) => <div key={slot}>
                <strong>{i ? 'Mobile' : 'Desktop'}</strong>
                <img alt={slot + ' crop'} src={i ? mobile : desktop} style={{objectPosition: i ? row.mx+'% '+row.my+'%' : row.x+'% '+row.y+'%'}} />
                {(i === 1 || row.source === 'upload') && <input type="file" aria-label={slot+' slide image'} accept="image/jpeg,image/webp,image/png" onChange={event => upload(event, slot)} />}
                {i === 1 && (row.mobileFile || row.customMobile && !row.resetMobile) &&
                    <Button variant="text" onClick={() => change({mobileFile: null, resetMobile: true})}>Use default mobile crop</Button>}
                {(i ? ['mx','my'] : ['x','y']).map((key, axis) => <label key={key}>{axis ? 'Vertical' : 'Horizontal'} · {row[key]}%
                    <input type="range" min="0" max="100" value={row[key]} onChange={event => change({ [key]: Number(event.target.value) })} />
                </label>)}
            </div>)}
        </div>
        {error && <p role="alert">{error}</p>}
        {['label','caption','alt'].map((key,i) => <label key={key}>{['Category label','Supporting caption','Alternative text'][i]}
            <input required={i !== 1} maxLength={[60,120,180][i]} value={row[key] ?? ''} onChange={event => change({[key]: event.target.value})} /></label>)}
        <label>Destination<select value={row.destination} onChange={event => change({destination:event.target.value})}>
            {!links[row.destination] && <option value={row.destination}>Unavailable — choose a destination</option>}
            {Object.entries(links).map(([id,label]) => <option value={id} key={id}>{label}</option>)}
        </select></label>
        <label><input type="checkbox" checked={row.enabled} onChange={event => change({enabled:event.target.checked})} /> Show on homepage</label>
    </div>;
}

export default function HeroSlidesEditor({ slideshow, content, adminUrl }) {
    const [busy, preparing] = useState(false);
    const rows = data => data.slides.map(row => ({...row, uploadPreview:row.source === 'upload' ? row.desktop : undefined}));
    const form = useForm({slides: rows(slideshow)});
    const slides = form.data.slides;
    const update = next => form.setData('slides',next);
    function save(automatic) {
        if (busy || form.processing) return;
        form.transform(({slides}) => automatic ? {_method:"patch",automatic:1} : { _method:"patch",automatic:0, slides:slides.map(
            ({ desktop,mobile,uploadPreview,customMobile,newSlide,...fields }) => fields
        ) });
        form.post(adminUrl+'/content/home/slides', {
            forceFormData:true,
            preserveScroll:true,
            onSuccess: page => {
                const saved = { slides:rows(page.props.slideshow) };
                form.setData(saved);
                form.setDefaults(saved);
            }
        });
    }
    return <form className="admin-panel slide-editor" onSubmit={event => {event.preventDefault();save(false)}}>
        <h2>Hero slides</h2>
        <p>{slideshow.automatic ? 'Automatic' : 'Curated'} · {slides.length} / 10. Save slides separately from homepage text and original images.</p>
        <fieldset disabled={busy || form.processing}>
            {slides.map((row,i) => {
                function move(step) {
                    const next = [...slides];
                    next.splice(i+step,0,...next.splice(i,1));
                    update(next);
                }
                return <div className="slide-row" key={row.id}>
                    <div className="actions">
                        <IconButton label="Move slide up" disabled={!i} onClick={()=>move(-1)}><ArrowUp /></IconButton>
                        <IconButton label="Move slide down" disabled={i===slides.length-1} onClick={()=>move(1)}><ArrowDown /></IconButton>
                        <IconButton label="Remove slide" disabled={slides.length===1} onClick={()=>update(slides.filter(item=>item!==row))}><Trash2 /></IconButton>
                    </div>
                    <details open={row.newSlide || Object.keys(form.errors).some(key => key.startsWith('slides.'+i+'.')) || undefined}>
                        <summary>{i+1}. {row.label || 'New slide'}{!row.enabled && ' · Hidden'}</summary>
                        <Slide row={{...row,originalDesktop:content.images.desktop,originalMobile:content.images.mobile}} {...slideshow} preparing={preparing}
                            change={patch=>update(slides.map(item=>item===row ? {...item,...patch}:item))} />
                    </details>
                </div>;
            })}
            <Button variant="secondary" disabled={slides.length>=10} onClick={()=>update([...slides,{id:crypto.randomUUID(),newSlide:true,source:'upload',label:'',alt:'',enabled:true,destination:'none',x:50,y:50,mx:50,my:50}])}>Add slide</Button>
            <Button variant="text" onClick={()=>window.confirm('Restore automatic slides and remove custom slide uploads?') && save(true)}>Restore automatic</Button>
        </fieldset>
        {Object.entries(form.errors).map(([key,message])=><p role="alert" key={key}>{key} · {message}</p>)}
        <Button type="submit" disabled={busy || !form.isDirty} busy={form.processing}>{busy?'Compressing…':'Save slides'}</Button>
    </form>;
}
