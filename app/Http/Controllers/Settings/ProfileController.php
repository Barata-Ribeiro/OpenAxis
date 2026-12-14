<?php

declare(strict_types=1);

namespace App\Http\Controllers\Settings;

use App\Http\Requests\Settings\ProfileDeleteRequest;
use App\Http\Requests\Settings\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Image\ImageException;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Image;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

final class ProfileController extends Controller
{
    /**
     * Show the user's profile settings page.
     */
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'mustVerifyEmail' => $request->user() instanceof MustVerifyEmail,
            'status' => $request->session()->get('status'),
        ]);
    }

    /**
     * Update the user's profile information.
     */
    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $user->fill($request->safe()->except(['avatar', 'avatar_url']));

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $file = $request->validated('avatar');
        $url = $request->validated('avatar_url');

        DB::transaction(function () use ($user, $file, $url): void {
            if ($file instanceof UploadedFile) {
                $user->avatar = $this->storeAvatar($file, $user->id);
            } elseif ($url !== null && $url !== $user->avatar) {
                $user->avatar = $url;
            }

            $user->save();
        });

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Profile updated.')]);

        return to_route('profile.edit');
    }

    public function destroyAvatar(Request $request): RedirectResponse
    {
        $request->user()->update(['avatar' => null]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Avatar deleted.')]);

        return to_route('profile.edit');
    }

    /**
     * Delete the user's profile.
     */
    public function destroy(ProfileDeleteRequest $request): RedirectResponse
    {
        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/');
    }

    private function storeAvatar(UploadedFile $file, int $userId): string
    {
        try {
            $path = Image::fromUpload($file)
                ->orient()
                ->cover(512, 512)
                ->toWebp()
                ->storePublicly('avatars/'.$userId, 'public');
        } catch (ImageException $exception) {
            report($exception);
            $path = false;
        }

        if ($path === false) {
            throw ValidationException::withMessages(['avatar' => 'This image could not be processed.']);
        }

        DB::afterRollBack(fn () => Storage::disk('public')->delete($path));

        return $path;
    }
}
