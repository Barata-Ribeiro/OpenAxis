<?php

namespace App\Http\Controllers\Settings;

use Asika\Agent\Agent;
use Carbon\Carbon;
use Exception;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;

class SessionController
{
    public function index(): Response
    {
        $rawSessions = DB::table(config('session.table'))
            ->distinct()
            ->select('id', 'user_id', 'ip_address', 'user_agent', 'last_activity')
            ->where('user_id', Auth::id())
            ->whereNotNull('user_id')
            ->orderByDesc('last_activity')
            ->get();

        $sessions = $rawSessions->map(function ($session) {
            $session->is_current_device = $session->id === session()->getId();
            $session->last_activity_label = Carbon::createFromTimestamp($session->last_activity)->diffForHumans();
            $session->last_activity = Carbon::createFromTimestamp($session->last_activity)->toFormattedDateString();
            $session->user_agent = $this->formatUserAgent($session->user_agent);

            return $session;
        });

        return Inertia::render('settings/sessions', [
            'sessions' => $sessions,
        ]);
    }

    public function destroy(string $sessionId): RedirectResponse
    {
        try {
            DB::transaction(function () use ($sessionId) {
                DB::table('sessions')
                    ->where('id', $sessionId)
                    ->where('user_id', Auth::id())
                    ->delete();
            });

            Inertia::flash('toast', ['type' => 'success', 'message' => 'Session deleted successfully']);

            return redirect()->back();
        } catch (Exception $e) {
            Inertia::flash('toast', ['type' => 'error', 'message' => 'Failed to terminate session']);

            Log::error('Failed to terminate session.', ['action_user_id' => Auth::id(), 'session_id' => $sessionId, 'error' => $e->getMessage()]);

            return to_route('sessions.index');
        }
    }

    private function formatUserAgent(string $userAgent): string
    {
        $agent = new Agent;
        $agent->setUserAgent($userAgent);

        $browser = (string) $agent->browser() ?: 'Unknown Browser';
        $version = (string) ($agent->version($browser) ?: '');
        $os = $agent->platform() ?: 'Unknown OS';
        $major = $version ? explode('.', $version)[0] : '';

        return trim($browser.($major ? " {$major}" : '')." / {$os}");
    }
}
