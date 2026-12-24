<?php

use App\Enums\StaffRole;
use App\Models\User;
use Database\Seeders\StaffSeeder;
use Illuminate\Support\Facades\Gate;
use Inertia\Testing\AssertableInertia as Assert;

test('guest visiting root is redirected to login', function () {
    $this->get('/')
        ->assertRedirect(route('login'));
});

test('authenticated staff visiting root is redirected to dashboard', function () {
    $staff = User::factory()->create();

    $this->actingAs($staff)
        ->get('/')
        ->assertRedirect(route('dashboard'));
});

test('guest visiting protected routes is redirected to login', function () {
    $this->get('/dashboard')->assertRedirect(route('login'));
    $this->get('/settings/profile')->assertRedirect(route('login'));
});

test('disabled auth routes return not found', function (string $method, string $uri) {
    $this->{$method}($uri)->assertNotFound();
})->with([
    'get register' => ['get', '/register'],
    'post register' => ['post', '/register'],
    'get forgot password' => ['get', '/forgot-password'],
    'post forgot password' => ['post', '/forgot-password'],
    'get reset password' => ['get', '/reset-password/fake-token'],
    'get two factor challenge' => ['get', '/two-factor-challenge'],
    'post two factor challenge' => ['post', '/two-factor-challenge'],
]);

test('login page renders without reset password enabled', function () {
    $this->get(route('login'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('canResetPassword', false)
        );
});

test('property admin has expected role helpers and can manage reports', function () {
    $admin = User::factory()->propertyAdmin()->create();

    expect($admin->role)->toBe(StaffRole::PropertyAdmin)
        ->and($admin->isPropertyAdmin())->toBeTrue()
        ->and($admin->isOperationsManager())->toBeFalse()
        ->and(Gate::forUser($admin)->allows('manage-reports'))->toBeTrue();
});

test('operations manager has expected role helpers and cannot manage reports', function () {
    $manager = User::factory()->operationsManager()->create();

    expect($manager->role)->toBe(StaffRole::OperationsManager)
        ->and($manager->isOperationsManager())->toBeTrue()
        ->and($manager->isPropertyAdmin())->toBeFalse()
        ->and(Gate::forUser($manager)->denies('manage-reports'))->toBeTrue();
});

test('inertia shares staff role attributes for authenticated user', function () {
    $admin = User::factory()->propertyAdmin()->create();

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user.role', StaffRole::PropertyAdmin->value)
            ->where('auth.user.role_label', 'Admin Properti')
            ->where('auth.user.is_property_admin', true)
        );

    $manager = User::factory()->operationsManager()->create();

    $this->actingAs($manager)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('auth.user.role', StaffRole::OperationsManager->value)
            ->where('auth.user.role_label', 'Manajer Operasional')
            ->where('auth.user.is_property_admin', false)
        );
});

test('staff seeder is idempotent and seeded staff can authenticate', function () {
    $this->seed(StaffSeeder::class);
    $this->seed(StaffSeeder::class);

    expect(User::query()->count())->toBe(2);

    $admin = User::query()->where('email', 'rina@teduhproperti.id')->firstOrFail();
    expect($admin->name)->toBe('Rina Wijaya')
        ->and($admin->role)->toBe(StaffRole::PropertyAdmin);

    $manager = User::query()->where('email', 'budi@teduhproperti.id')->firstOrFail();
    expect($manager->name)->toBe('Budi Santoso')
        ->and($manager->role)->toBe(StaffRole::OperationsManager);

    $this->post(route('login.store'), [
        'email' => 'rina@teduhproperti.id',
        'password' => 'password',
    ])->assertRedirect(route('dashboard', absolute: false));

    $this->assertAuthenticatedAs($admin);

    $this->post(route('logout'));

    $this->post(route('login.store'), [
        'email' => 'budi@teduhproperti.id',
        'password' => 'password',
    ])->assertRedirect(route('dashboard', absolute: false));

    $this->assertAuthenticatedAs($manager);
});
