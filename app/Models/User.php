<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use OwenIt\Auditing\Contracts\Auditable;
use Spatie\Permission\Traits\HasRoles;
use Zap\Models\Concerns\HasSchedules;

/**
 * @mixin IdeHelperUser
 */
#[Fillable(['name', 'email', 'password', 'avatar', 'birth_date', 'phone_number', 'address', 'sex', 'gender_identity', 'pronouns'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements Auditable, MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasRoles, HasSchedules, Notifiable, \OwenIt\Auditing\Auditable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    protected static function booted(): void
    {
        static::updated(function (self $user): void {
            if ($user->wasChanged('avatar')) {
                $user->deleteOriginalAvatar();
            }
        });

        static::deleted(function (self $user): void {
            $user->deleteOriginalAvatar();
        });
    }

    /** @return Attribute<string|null, never> */
    protected function avatar(): Attribute
    {
        return Attribute::get(fn (?string $value): ?string => $value !== null && str_starts_with($value, 'avatars/')
            ? Storage::disk('public')->url($value)
            : $value);
    }

    private function deleteOriginalAvatar(): void
    {
        $path = $this->getRawOriginal('avatar');

        if (is_string($path) && dirname($path) === 'avatars/'.$this->id) {
            DB::afterCommit(fn () => Storage::disk('public')->delete($path));
        }
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'birth_date' => 'date',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /**
     * Scope a query to only include super admin users.
     *
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function isSuperAdmin(Builder $query): void
    {
        $query->whereHas('roles', fn ($q): Builder => $q->where('name', 'super-admin'));
    }

    /** @param Builder<self> $query */
    #[Scope]
    protected function search(Builder $query, string $term): void
    {
        $term = trim($term);

        if ($term === '') {
            return;
        }

        $driver = $this->getConnection()->getDriverName();

        if ($driver === 'pgsql') {
            $query->whereRaw(<<<'SQL'
                (to_tsvector('simple', name) || to_tsvector('simple', email)
                    || to_tsvector('simple', COALESCE(address, ''))
                    || to_tsvector('simple', COALESCE(phone_number, '')))
                @@ plainto_tsquery('simple', ?)
                SQL, [$term]);

            return;
        }

        if ($driver === 'mysql') {
            $query->whereFullText(['name', 'email', 'address', 'phone_number'], $term);

            return;
        }

        $query->where(function (Builder $matches) use ($term): void {
            $matches->orWhereLike('name', "%$term%")
                ->orWhereLike('email', "%$term%")
                ->orWhereLike('address', "%$term%")
                ->orWhereLike('phone_number', "%$term%");
        });
    }
}
