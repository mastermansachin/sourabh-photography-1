<?php

namespace App\Http\Controllers;

use App\Models\ContactMessage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class EnquiryController extends Controller
{
    public function index(Request $request): Response|RedirectResponse
    {
        $inbox = ContactMessage::whereNull('archived_at');
        $folders = [
            'inbox' => $inbox,
            'unread' => (clone $inbox)->whereNull('read_at'),
            'replied' => (clone $inbox)->whereNotNull('replied_at'),
            'archived' => ContactMessage::whereNotNull('archived_at'),
        ];
        $folder = $request->query('folder', 'inbox');
        abort_unless(is_string($folder) && isset($folders[$folder]), 404);
        $counts = array_map(fn ($query): int => $query->count(), $folders);
        $page = max(1, $request->integer('page', 1));
        $last = max(1, (int) ceil($counts[$folder] / 10));
        if ($page > $last) {
            return redirect()->route('admin.enquiries.index', ['folder' => $folder, 'page' => $last]);
        }

        $rows = $folders[$folder]->latest('id')->forPage($page, 10)
            ->get(['id', 'name', 'project_type', 'created_at', 'read_at', 'replied_at']);
        $id = $request->integer('view');
        $selected = $rows->contains('id', $id) ? $id : $rows->first()?->id;

        return Inertia::render('Admin/Enquiries', [
            'folder' => $folder,
            'counts' => $counts,
            'rows' => $rows,
            'page' => $page,
            'last' => $last,
            'selected' => $selected ? ContactMessage::find($selected) : null,
        ]);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $action = $request->validate([
            'action' => ['required', Rule::in(['read', 'replied', 'archive', 'restore'])],
        ])['action'];

        DB::transaction(function () use ($id, $action): void {
            $enquiry = ContactMessage::lockForUpdate()->findOrFail($id);
            if ($action === 'archive') {
                $enquiry->archived_at ??= now();
            } elseif ($action === 'restore') {
                $enquiry->archived_at = null;
            } else {
                $enquiry->read_at ??= now();
                if ($action === 'replied') {
                    $enquiry->replied_at ??= now();
                }
            }
            $enquiry->save();
        });

        return back()->with('status', match ($action) {
            'read' => 'Marked as read.',
            'replied' => 'Marked as replied.',
            'archive' => 'Enquiry archived.',
            'restore' => 'Enquiry restored to the inbox.',
        });
    }
}
