<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class GalleryImages
{
    /** @return array{upload:string,image:string,preview:string} */
    public function store(UploadedFile $file): array
    {
        $id = (string) Str::uuid();
        $image = @imagecreatefromstring($file->get());
        if (! $image) {
            throw ValidationException::withMessages(['photos' => 'Unable to read the image.']);
        }

        try {
            foreach (['full' => 1920, 'preview' => 720] as $size => $limit) {
                $width = imagesx($image);
                $height = imagesy($image);
                $ratio = min(1, $limit / max($width, $height));
                $w = max(1, (int) round($ratio * $width));
                $h = max(1, (int) round($ratio * $height));
                $output = imagecreatetruecolor($w, $h);
                imagefill($output, 0, 0, imagecolorallocate($output, 255, 255, 255));
                imagecopyresampled($output, $image, 0, 0, 0, 0, $w, $h, $width, $height);
                $stream = fopen('php://temp', 'w+b');
                try {
                    if (! imagejpeg($output, $stream, $size === 'full' ? 86 : 78)
                        || ! Storage::disk('local')->put("gallery/$id/$size.jpg", $stream)) {
                        throw new RuntimeException('Unable to save gallery image.');
                    }
                } finally {
                    fclose($stream);
                }
            }
        } catch (Throwable $error) {
            $this->remove($id);
            throw $error;
        }

        return [
            'upload' => $id,
            'image' => route('gallery.media', [$id, 'full'], false),
            'preview' => route('gallery.media', [$id, 'preview'], false),
        ];
    }

    public function remove(string $id): void
    {
        Storage::disk('local')->deleteDirectory("gallery/$id");
    }
}
