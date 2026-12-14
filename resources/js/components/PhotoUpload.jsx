import { router } from '@inertiajs/react';
import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from './Actions';

export async function preparePhoto(file) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        throw new Error('Choose JPEG, PNG or WebP images.');
    }
    const image = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    try {
        const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
    } finally {
        image.close();
    }
    for (const quality of [.94, .84, .72, .58]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (blob && blob.size <= 1024 * 1024) return new File([blob], 'photo.jpg', { type: blob.type });
    }
    throw new Error('This photograph is too large. Try a smaller version.');
}

export default function PhotoUpload({ url }) {
    const input = useRef(null);
    const [progress, setProgress] = useState('');
    const [error, setError] = useState('');
    async function upload(event) {
        const files = Array.from(event.target.files);
        event.target.value = '';
        if (!files.length) return;
        if (files.length > 6) return setError('Select up to six photos at a time.');
        setError('');

        try {
            const photos = [];
            for (const file of files) {
                setProgress('Compressing ' + (photos.length + 1) + ' of ' + files.length);
                photos.push(await preparePhoto(file));
            }
            setProgress('Uploading…');
            router.post(url, { photos }, {
                preserveScroll: true,
                onProgress: event => setProgress(event.percentage === 100 ? 'Saving photos…' : 'Uploading ' + event.percentage + '%'),
                onError: errors => setError(Object.values(errors)[0]),
                onFinish: () => setProgress(''),
            });
        } catch (reason) {
            setError(reason.message || 'Could not read the selected file.');
            setProgress('');
        }
    }
    return <div className="admin-upload">
        <input hidden type="file" ref={input} multiple accept="image/jpeg,image/png,image/webp" onChange={upload} />
        <Button busy={!!progress} onClick={() => input.current.click()}><Upload size={16} />{progress || 'Add photos'}</Button>
        {error && <p role="alert">{error}</p>}
    </div>;
}
