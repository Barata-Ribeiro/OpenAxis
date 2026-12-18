<?php

declare(strict_types=1);

namespace App\Http\Controllers\Erp\Administrative;

use App\Concerns\Erp\ErpResourceResponses;
use App\Concerns\Erp\ManagesErpPermissions;
use App\Enums\RoleEnum;
use App\Http\Requests\Erp\Administrative\RoleRequest;
use App\Http\Requests\Erp\DataTableRequest;
use App\Models\User;
use DomainException;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Routing\Controller;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use InertiaUI\Modal\Modal;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

use function count;

final class RoleController extends Controller
{
    use ErpResourceResponses, ManagesErpPermissions;

    private const string PAGE = 'erp/administrative/roles';

    private const string INDEX_ROUTE = 'erp.administrative.roles.index';

    private const string INDEX_PERMISSION = 'role.index';

    public function index(DataTableRequest $request): Response
    {
        $roles = $this->roles()->select(['id', 'name', 'guard_name'])->withCount(['users', 'permissions']);
        $table = $request->tableQuery();
        $page = $table->paginate(DB::query()->fromSub($roles, 'roles'), [
            'name' => 'text',
            'guard_name' => 'text',
            'users_count' => 'number',
            'permissions_count' => 'number',
        ], ['name', 'guard_name'], 'name');

        return Inertia::render(self::PAGE.'/index', ['table' => $table->response($page)]);
    }

    public function create(Request $request): Modal|Response
    {
        return $this->form($request, 'create');
    }

    public function store(RoleRequest $request): RedirectResponse
    {
        $this->writeResource(fn () => $this->save($request->user(), new Role, $request->validated()));

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Role created.'));
    }

    public function show(Request $request, Role $role): Modal|Response
    {
        $this->ensureGuard($role);

        $permissions = $role->permissions()->toBase()->orderBy('permissions.title')->orderBy('permissions.id')
            ->get(['permissions.id', 'permissions.title as label']);

        return $this->renderResource($request, self::PAGE.'/show', self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => $role->name,
            'details' => [
                'Name' => $role->name,
                'Guard name' => $role->guard_name,
                'Permissions' => ['badges' => $permissions->all()],
            ],
        ]);
    }

    public function edit(Request $request, Role $role): Modal|Response
    {
        $this->ensureGuard($role);
        $this->authorizeChange($request->user(), $role);

        return $this->form($request, 'edit', $role);
    }

    public function update(RoleRequest $request, Role $role): RedirectResponse
    {
        $this->writeResource(function () use ($request, $role): void {
            $locked = $this->roles()->whereKey($role->getKey())->lockForUpdate()->firstOrFail();
            $this->authorizeChange($request->user(), $locked);
            $this->save($request->user(), $locked, $request->validated());
        });

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Role updated.'));
    }

    public function destroy(Request $request, Role $role): RedirectResponse
    {
        $this->writeResource(function () use ($request, $role): void {
            $locked = $this->roles()->whereKey($role->getKey())->lockForUpdate()->firstOrFail();
            $actor = $request->user();
            $this->authorizeChange($actor, $locked);

            if ($locked->users()->exists()) {
                throw new DomainException('This record is still in use and cannot be removed.');
            }

            $locked->delete();
        });

        return $this->resourceRedirect($request, self::INDEX_ROUTE, self::INDEX_PERMISSION, __('Role deleted.'));
    }

    private function form(Request $request, string $view, ?Role $role = null): Modal|Response
    {
        $actor = $request->user();

        return $this->renderResource($request, self::PAGE.'/'.$view, self::INDEX_ROUTE, self::INDEX_PERMISSION, [
            'title' => $role === null ? 'New role' : 'Edit role',
            'id' => $role?->getKey(),
            'values' => $role === null ? [] : ['name' => $role->name, 'permission_ids' => $role->permissions()->pluck('permissions.id')],
            'choices' => [
                'permission_ids' => $this->assignablePermissions($actor)
                    ->map(fn (Permission $permission): array => ['id' => $permission->id, 'name' => $permission->getAttribute('title')])
                    ->values(),
            ],
        ]);
    }

    /** @param array<string, mixed> $data */
    private function save(User $actor, Role $role, array $data): void
    {
        $ids = $data['permission_ids'] ?? [];
        $permissions = $this->assignablePermissions($actor)->whereIn('id', $ids);

        throw_unless(
            $permissions->count() === count($ids),
            AuthorizationException::class,
            'You cannot assign one or more of the selected permissions.',
        );
        throw_if(
            $role->name === RoleEnum::SuperAdmin->value || $data['name'] === RoleEnum::SuperAdmin->value,
            AuthorizationException::class,
            'You cannot create or modify the Super Admin role.',
        );

        $role->forceFill(['name' => $data['name'], 'guard_name' => config('auth.defaults.guard', 'web')])->save();
        $role->syncPermissions($permissions);
    }

    private function authorizeChange(User $actor, Role $role): void
    {
        throw_if($role->name === RoleEnum::SuperAdmin->value, AuthorizationException::class, 'You cannot modify or delete the Super Admin role.');
        throw_unless(
            $role->permissions()->pluck('name')->every(fn (string $name): bool => $actor->can($name)),
            AuthorizationException::class,
            'You cannot modify or delete a role with permissions you do not have.',
        );
    }

    private function ensureGuard(Role $role): void
    {
        throw_unless($role->guard_name === config('auth.defaults.guard', 'web'), ModelNotFoundException::class, 'Role not found.');
    }

    /** @return Builder<Role> */
    private function roles(): Builder
    {
        return Role::query()->where('guard_name', config('auth.defaults.guard', 'web'));
    }
}
