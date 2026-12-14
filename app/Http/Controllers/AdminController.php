<?php

namespace App\Http\Controllers;

use App\Models\ContactMessage;
use App\Models\PortfolioGallery;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AdminController extends Controller
{
    private function setupAvailable(): bool
    {
        return strlen((string) config('auth.admin_setup_token')) >= 32 && ! User::where('is_admin', true)->exists();
    }

    public function index(Request $request): Response
    {
        if (! $request->user()?->is_admin) {
            return Inertia::render('Admin/Login', ['setup' => $this->setupAvailable()]);
        }

        return Inertia::render('Admin/Dashboard', [
            'galleries' => $this->galleries(),
            'enquiries' => ContactMessage::count(),
            'unread' => ContactMessage::whereNull('archived_at')->whereNull('read_at')->count(),
            'recent' => ContactMessage::whereNull('archived_at')->latest('id')->limit(5)
                ->get(['id', 'name', 'project_type', 'created_at', 'read_at']),
        ]);
    }

    public function categories(): Response
    {
        return Inertia::render('Admin/Categories', ['galleries' => $this->galleries()]);
    }

    private function galleries(): Collection
    {
        $albums = PortfolioGallery::ordered()->with('cover')->withCount('photos')->get();

        return $albums->map(fn (PortfolioGallery $album): array => [
            'title' => $album->title,
            'published' => $album->published,
            'thumbnail' => $album->cover?->preview,
            'count' => $album->photos_count,
            'url' => route('admin.galleries.edit', $album),
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        $setup = $this->setupAvailable();
        $credentials = $request->validate([
            'email' => ['required', 'email', 'max:190'],
            'password' => $setup ? ['required', 'string', 'min:12', 'max:72', 'confirmed'] : ['required', 'string', 'max:255'],
        ]);

        if ($setup) {
            $request->validate(['setup_token' => ['required', 'string']]);
            if (! hash_equals(config('auth.admin_setup_token'), $request->input('setup_token'))) {
                throw ValidationException::withMessages(['setup_token' => 'Invalid setup code.']);
            }
            Cache::lock('first-studio-admin', 30)->block(5, function () use ($credentials): void {
                abort_unless($this->setupAvailable(), 403);
                validator($credentials, ['email' => 'unique:users,email'])->validate();
                $user = new User(['name' => 'Studio Admin', ...$credentials]);
                $user->is_admin = true;
                $user->save();
                Auth::login($user);
            });
        } elseif (! Auth::attempt([...$credentials, 'is_admin' => true])) {
            throw ValidationException::withMessages(['email' => 'The email or password is incorrect.']);
        }

        $request->session()->regenerate();

        return redirect()->route('admin.index');
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        Inertia::clearHistory();

        return redirect()->route('admin.index');
    }
}
