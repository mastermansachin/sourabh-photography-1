import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const sources = JSON.parse(await readFile(new URL('./photos.json', import.meta.url)));
const output = 'public/images/portfolio';
const collections = [];
let total = 0;

async function resize(file, name, width) {
    const result = await sharp('public/sample/' + file)
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 81, effort: 5 })
        .toFile(output + '/' + name + '.webp');
    total += result.size;
    return output.slice('public'.length) + '/' + name + '.webp';
}

await mkdir(output, { recursive: true });
for (const [title, files] of Object.entries(sources)) {
    const slug = title.toLowerCase().replace(/[^a-z]+/g, '-');
    const images = [];
    for (const [index, file] of files.entries()) {
        images.push(await resize(file, slug + '-' + (index + 1), 1440));
    }
    const thumbnail = await resize(files[0], slug + '-small', 720);
    collections.push({ title, images, thumbnail });
}
await resize(sources['Business Portraits'][1], 'hero', 2048);
await resize(sources['Business Portraits'][2], 'hero-mobile', 900);
await writeFile('config/photos.json', JSON.stringify(collections, null, 4) + '\n');
console.log(collections.length + ' collections, ' + (total / 1048576).toFixed(2) + ' MiB of WebP images');
