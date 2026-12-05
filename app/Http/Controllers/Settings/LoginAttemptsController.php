<?php

namespace App\Http\Controllers\Settings;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\SuspiciousLogin\Models\LoginAttempt;
use Throwable;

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

    public function destroy(Request $request): RedirectResponse
    {
        try {
            DB::transaction(LoginAttempt::query()
                ->whereMorphedTo('authenticatable', $request->user())
                ->delete(...));

            Inertia::flash('toast', ['type' => 'success', 'message' => 'Login attempts cleared successfully']);

            return to_route('login-attempts.index');
        } catch (Throwable $e) {
            report($e);
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Failed to clear login attempts']);
            Log::error('Failed to clear login attempts', ['action_user_id' => Auth::id(), 'error' => $e->getMessage()]);

            return redirect()->back();
        }
    }
}
