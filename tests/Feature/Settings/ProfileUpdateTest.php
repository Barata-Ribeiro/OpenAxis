<?php

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Image\ImageException;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Image;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('profile page is displayed', function (): void {
    $user = User::factory()->create(['avatar' => '/avatars/profile.webp']);

    $response = $this
        ->actingAs($user)
        ->get(route('profile.edit'));

    $response->assertOk()->assertInertia(fn (Assert $page) => $page
        ->component('settings/profile')
        ->where('auth.user.avatar', '/avatars/profile.webp'));
});

test('profile information can be updated', function (): void {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'birth_date' => '1992-02-29',
            'phone_number' => '+55 11 98765-4321',
            'address' => 'Rua das Flores, 123',
            'sex' => 'female',
            'gender_identity' => 'Woman',
            'pronouns' => 'she/her',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    $user->refresh();

    expect($user->name)->toBe('Test User')
        ->and($user->email)->toBe('test@example.com')
        ->and($user->email_verified_at)->toBeNull()
        ->and($user->birth_date->toDateString())->toBe('1992-02-29')
        ->and($user->phone_number)->toBe('+55 11 98765-4321')
        ->and($user->address)->toBe('Rua das Flores, 123')
        ->and($user->sex)->toBe('female')
        ->and($user->gender_identity)->toBe('Woman')
        ->and($user->pronouns)->toBe('she/her');
});

test('an uploaded avatar is saved as a public square WebP and shared with the profile', function (): void {
    $disk = Storage::fake('public');
    $user = User::factory()->create(['avatar' => 'https://example.com/old.jpg']);

    $this->actingAs($user)->post(route('profile.update'), [
        ...$user->only('name', 'email'),
        '_method' => 'PATCH',
        'avatar' => UploadedFile::fake()->image('portrait.png', 800, 600),
        'avatar_url' => '',
    ])->assertSessionHasNoErrors()->assertRedirectToRoute('profile.edit');

    $path = $user->refresh()->getRawOriginal('avatar');
    expect($path)->toStartWith("avatars/{$user->id}/")->toEndWith('.webp');
    $disk->assertExists($path);
    expect(getimagesize($disk->path($path)))->toMatchArray([512, 512, 'mime' => 'image/webp']);
    $this->get(route('profile.edit'))->assertInertia(fn (Assert $page) => $page
        ->where('auth.user.avatar', $disk->url($path)));
});

test('a remote avatar URL replaces the previous upload', function (): void {
    $disk = Storage::fake('public');
    $user = User::factory()->create();
    $path = "avatars/{$user->id}/old.webp";
    $disk->put($path, 'old avatar');
    $user->update(['avatar' => $path]);
    $url = 'https://example.com/portrait?size=200';

    $this->actingAs($user)->patch(route('profile.update'), [
        ...$user->only('name', 'email'),
        'avatar_url' => $url,
    ])->assertSessionHasNoErrors()->assertRedirectToRoute('profile.edit');

    expect($user->refresh()->avatar)->toBe($url);
    $disk->assertMissing($path);
});

test('pasting the public URL of the current upload keeps its file', function (): void {
    $disk = Storage::fake('public', ['url' => 'https://example.com/storage']);
    $user = User::factory()->create();
    $path = "avatars/{$user->id}/photo.webp";
    $disk->put($path, 'avatar');
    $user->update(['avatar' => $path]);

    $this->actingAs($user)->patch(route('profile.update'), [
        ...$user->only('name', 'email'),
        'avatar_url' => $disk->url($path),
    ])->assertSessionHasNoErrors();

    expect($user->refresh()->getRawOriginal('avatar'))->toBe($path);
    $disk->assertExists($path);
});

test('a processing failure preserves the previous upload', function (): void {
    $disk = Storage::fake('public');
    $user = User::factory()->create();
    $path = "avatars/{$user->id}/photo.webp";
    $disk->put($path, 'avatar');
    $user->update(['avatar' => $path]);
    Exceptions::fake();
    Image::shouldReceive('fromUpload')->once()->andThrow(new ImageException);

    $this->actingAs($user)->patch(route('profile.update'), [
        ...$user->only('name', 'email'),
        'avatar' => UploadedFile::fake()->image('new.jpg'),
    ])->assertSessionHasErrors(['avatar' => 'This image could not be processed.']);

    Exceptions::assertReported(ImageException::class);
    expect($user->refresh()->getRawOriginal('avatar'))->toBe($path);
    $disk->assertExists($path);
});

test('cleared avatar inputs preserve the saved avatar', function (): void {
    $user = User::factory()->create(['avatar' => 'https://example.com/portrait.jpg']);

    $this->actingAs($user)->patch(route('profile.update'), [
        'name' => 'New name',
        'email' => $user->email,
        'avatar' => null,
        'avatar_url' => '',
    ])->assertSessionHasNoErrors();

    expect($user->refresh()->name)->toBe('New name')
        ->and($user->avatar)->toBe('https://example.com/portrait.jpg');
});

test('invalid avatar changes leave the profile untouched', function (array $input, string $field): void {
    $disk = Storage::fake('public');
    $user = User::factory()->create(['avatar' => 'https://example.com/old.jpg']);

    $this->actingAs($user)->patch(route('profile.update'), [
        'name' => 'New name',
        'email' => $user->email,
        ...$input,
    ])->assertSessionHasErrors($field);

    $saved = $user->fresh();
    expect($saved->name)->toBe($user->name)
        ->and($saved->avatar)->toBe('https://example.com/old.jpg');
    $disk->assertEmpty();
})->with([
    'unsupported scheme' => [['avatar_url' => 'ftp://example.com/photo.jpg'], 'avatar_url'],
    'URL too long' => [['avatar_url' => 'https://example.com/'.str_repeat('a', 236)], 'avatar_url'],
    'file too large' => [fn (): array => ['avatar' => UploadedFile::fake()->image('photo.jpg')->size(2049)], 'avatar'],
    'image too wide' => [fn (): array => ['avatar' => UploadedFile::fake()->image('photo.jpg', 4097, 10)], 'avatar'],
    'both sources' => [fn (): array => [
        'avatar' => UploadedFile::fake()->image('photo.jpg'),
        'avatar_url' => 'https://example.com/photo.jpg',
    ], 'avatar_url'],
]);

test('deleting an avatar removes only the upload of the signed-in user', function (): void {
    $disk = Storage::fake('public');
    $user = User::factory()->create();
    $other = User::factory()->create();
    $path = "avatars/{$user->id}/photo.webp";
    $otherPath = "avatars/{$other->id}/photo.webp";
    $disk->put($path, 'my avatar');
    $disk->put($otherPath, 'other avatar');
    $user->update(['avatar' => $path]);
    $other->update(['avatar' => $otherPath]);

    $this->actingAs($user)->delete(route('profile.avatar.destroy'), ['id' => $other->id])
        ->assertRedirectToRoute('profile.edit');

    expect($user->refresh()->avatar)->toBeNull()
        ->and($other->refresh()->avatar)->toBe($disk->url($otherPath));
    $disk->assertMissing($path)->assertExists($otherPath);
});

test('guests cannot delete an avatar', function (): void {
    $this->delete(route('profile.avatar.destroy'))->assertRedirectToRoute('login');
});

test('invalid profile details prevent the update', function (): void {
    $user = User::factory()->create(['address' => 'Rua das Flores, 123']);

    $this->actingAs($user)->patch(route('profile.update'), [
        'name' => $user->name,
        'email' => $user->email,
        'address' => 'Rua Nova, 456',
        'avatar' => 'not-an-image',
        'birth_date' => '1993-02-29',
        'sex' => 'invalid',
    ])->assertSessionHasErrors(['avatar', 'birth_date', 'sex']);

    expect($user->refresh()->address)->toBe('Rua das Flores, 123');
});

test('email is stored in lowercase so the user can still log in', function () {
    $user = User::factory()->create();

    $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => 'Test@Example.com',
        ])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->email)->toBe('test@example.com');

    $this->post(route('logout'));

    $this->post(route('login.store'), [
        'email' => 'Test@Example.com',
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($user);
});

test('email must be unique regardless of case', function () {
    User::factory()->create(['email' => 'taken@example.com']);

    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('profile.edit'))
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => 'Taken@Example.com',
        ]);

    $response
        ->assertSessionHasErrors('email')
        ->assertRedirect(route('profile.edit'));
});

test('email verification status is unchanged when the email address is unchanged', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('profile.update'), [
            'name' => 'Test User',
            'email' => $user->email,
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('profile.edit'));

    expect($user->refresh()->email_verified_at)->not->toBeNull();
});

test('user can delete their account', function () {
    $disk = Storage::fake('public');
    $user = User::factory()->create();
    $path = "avatars/{$user->id}/photo.webp";
    $disk->put($path, 'avatar');
    $user->update(['avatar' => $path]);

    $response = $this
        ->actingAs($user)
        ->delete(route('profile.destroy'), [
            'password' => 'password',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('home'));

    $this->assertGuest();
    expect($user->fresh())->toBeNull();
    $disk->assertMissing($path);
});

test('correct password must be provided to delete account', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('profile.edit'))
        ->delete(route('profile.destroy'), [
            'password' => 'wrong-password',
        ]);

    $response
        ->assertSessionHasErrors('password')
        ->assertRedirect(route('profile.edit'));

    expect($user->fresh())->not->toBeNull();
});
