<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ContactMessage extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'read_at' => 'datetime',
            'replied_at' => 'datetime',
            'archived_at' => 'datetime',
        ];
    }

    protected $fillable = ['name', 'email', 'phone', 'project_type', 'shoot_date', 'message'];
}
