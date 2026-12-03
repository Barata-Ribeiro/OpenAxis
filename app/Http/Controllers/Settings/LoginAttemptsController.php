<?php

namespace App\Http\Controllers\Settings;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\SuspiciousLogin\Models\LoginAttempt;

class LoginAttemptsController
{
    public function index(Request $request): Response
    {
        $attempts = LoginAttempt::query()
            ->whereMorphedTo('authenticatable', $request->user())
            ->get();

        return Inertia::render('settings/login-attempts', [
            'attempts' => Inertia::defer(fn () => $attempts),
        ]);
    }
}
