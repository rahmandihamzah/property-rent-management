<?php

use App\Enums\ReportStatus;
use App\Models\MonthlyReport;
use App\Models\Property;
use App\Models\User;
use Carbon\CarbonImmutable;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->travelTo(CarbonImmutable::create(2026, 12, 24, 14, 0, 0));
});

test('guests are redirected to login for all monthly report routes', function () {
    $report = MonthlyReport::factory()->create();

    $this->get(route('reports.index'))->assertRedirect(route('login'));
    $this->get(route('reports.create'))->assertRedirect(route('login'));
    $this->post(route('reports.store'), [])->assertRedirect(route('login'));
    $this->get(route('reports.show', $report))->assertRedirect(route('login'));
    $this->get(route('reports.edit', $report))->assertRedirect(route('login'));
    $this->put(route('reports.update', $report), [])->assertRedirect(route('login'));
    $this->delete(route('reports.destroy', $report))->assertRedirect(route('login'));
});

test('both roles can view monthly reports index ordered by latest period with accurate counts', function () {
    $admin = User::factory()->propertyAdmin()->create(['name' => 'Rina Wijaya']);
    $manager = User::factory()->operationsManager()->create();

    $griya = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    $kos = Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);

    $octFinal = MonthlyReport::factory()->for($griya)->finalized()->byStaff($admin)->forPeriod(10, 2026)->create();
    $novDraft = MonthlyReport::factory()->for($griya)->draft()->byStaff($admin)->forPeriod(11, 2026)->create();
    $decDraft = MonthlyReport::factory()->for($kos)->draft()->byStaff($admin)->forPeriod(12, 2026)->create();

    $this->actingAs($admin)
        ->get(route('reports.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->has('reports.data', 3)
            ->where('reports.data.0.id', $decDraft->id)
            ->where('reports.data.0.can_edit', true)
            ->where('reports.data.0.can_delete', true)
            ->where('reports.data.1.id', $novDraft->id)
            ->where('reports.data.2.id', $octFinal->id)
            ->where('reports.data.2.can_edit', false)
            ->where('reports.data.2.can_delete', false)
            ->where('summary.total_count', 3)
            ->where('summary.total_draft_count', 2)
            ->where('summary.draft_count', 2)
            ->where('summary.final_count', 1)
        );

    $this->actingAs($manager)
        ->get(route('reports.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->has('reports.data', 3)
            ->where('reports.data.0.can_edit', false)
            ->where('reports.data.0.can_delete', false)
            ->where('reports.data.1.can_edit', false)
            ->where('reports.data.1.can_delete', false)
            ->where('reports.data.2.can_edit', false)
            ->where('reports.data.2.can_delete', false)
        );
});

test('monthly reports index filters by property, period, and status', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $griya = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    $kos = Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);

    $griyaDecDraft = MonthlyReport::factory()->for($griya)->draft()->forPeriod(12, 2026)->create();
    MonthlyReport::factory()->for($griya)->finalized()->forPeriod(11, 2026)->create();
    MonthlyReport::factory()->for($kos)->finalized()->forPeriod(12, 2026)->create();

    $this->actingAs($admin)
        ->get(route('reports.index', [
            'property_id' => $griya->id,
            'period_month' => 12,
            'period_year' => 2026,
            'status' => 'draft',
        ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->has('reports.data', 1)
            ->where('reports.data.0.id', $griyaDecDraft->id)
            ->where('summary.total_count', 3)
            ->where('summary.total_draft_count', 1)
            ->where('summary.draft_count', 1)
            ->where('summary.final_count', 0)
            ->where('filters.property_id', (string) $griya->id)
            ->where('filters.period_month', '12')
            ->where('filters.period_year', '2026')
            ->where('filters.status', 'draft')
        );
});

test('both roles can view monthly report detail with accurate audit metadata and action flags', function () {
    $creator = User::factory()->propertyAdmin()->create(['name' => 'Rina Wijaya']);
    $manager = User::factory()->operationsManager()->create();
    $property = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    $finalizedAt = CarbonImmutable::create(2026, 12, 22, 10, 5, 0);

    $finalReport = MonthlyReport::factory()
        ->for($property)
        ->byStaff($creator)
        ->finalized($finalizedAt)
        ->forPeriod(12, 2026)
        ->create([
            'occupied_units' => 18,
            'rent_received' => 32_500_000,
            'arrears' => 2_000_000,
            'notes' => 'Catatan bulan Desember.',
        ]);

    $draftReport = MonthlyReport::factory()
        ->for($property)
        ->byStaff($creator)
        ->draft()
        ->forPeriod(11, 2026)
        ->create();

    $this->actingAs($manager)
        ->get(route('reports.show', $finalReport))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/show')
            ->where('report.id', $finalReport->id)
            ->where('report.property.name', 'Griya Bintaro')
            ->where('report.occupied_units', 18)
            ->where('report.rent_received', 32_500_000)
            ->where('report.arrears', 2_000_000)
            ->where('report.notes', 'Catatan bulan Desember.')
            ->where('report.status', 'final')
            ->where('report.creator.name', 'Rina Wijaya')
            ->where('report.updater.name', 'Rina Wijaya')
            ->where('report.finalized_at', $finalizedAt->toIso8601String())
            ->where('report.can_edit', false)
            ->where('report.can_delete', false)
        );

    $this->actingAs($creator)
        ->get(route('reports.show', $draftReport))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/show')
            ->where('report.id', $draftReport->id)
            ->where('report.status', 'draft')
            ->where('report.finalized_at', null)
            ->where('report.can_edit', true)
            ->where('report.can_delete', true)
        );
});

test('property admin can create a draft monthly report and audit fields are set automatically', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $otherUser = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);

    $this->actingAs($admin)
        ->get(route('reports.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/create')
            ->has('properties', 1)
            ->has('existing_periods', 0)
            ->where('default_month', 12)
            ->where('default_year', 2026)
        );

    $this->actingAs($admin)
        ->post(route('reports.store'), [
            'property_id' => $property->id,
            'period_month' => 12,
            'period_year' => 2026,
            'occupied_units' => 31,
            'rent_received' => 46_500_000,
            'arrears' => 3_000_000,
            'notes' => 'Konfirmasi per 28 Des 2026.',
            'status' => 'final',
            'created_by' => $otherUser->id,
            'updated_by' => $otherUser->id,
            'finalized_at' => now()->toIso8601String(),
        ])
        ->assertRedirect(route('reports.index'))
        ->assertInertiaFlash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil disimpan sebagai Draft.',
        ]);

    $report = MonthlyReport::query()->firstOrFail();

    expect($report->property_id)->toBe($property->id)
        ->and($report->period_month)->toBe(12)
        ->and($report->period_year)->toBe(2026)
        ->and($report->occupied_units)->toBe(31)
        ->and($report->rent_received)->toBe(46_500_000)
        ->and($report->arrears)->toBe(3_000_000)
        ->and($report->notes)->toBe('Konfirmasi per 28 Des 2026.')
        ->and($report->status)->toBe(ReportStatus::Draft)
        ->and($report->created_by)->toBe($admin->id)
        ->and($report->updated_by)->toBe($admin->id)
        ->and($report->finalized_at)->toBeNull();
});

test('creating a duplicate monthly report for same property and period fails validation with clear message', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['total_units' => 20]);

    MonthlyReport::factory()->for($property)->forPeriod(12, 2026)->create();

    $this->actingAs($admin)
        ->post(route('reports.store'), [
            'property_id' => $property->id,
            'period_month' => 12,
            'period_year' => 2026,
            'occupied_units' => 15,
            'rent_received' => 20_000_000,
            'arrears' => 0,
            'notes' => null,
        ])
        ->assertSessionHasErrors([
            'period_month' => 'Laporan Bulanan untuk Properti dan Periode Laporan tersebut sudah ada.',
        ]);

    expect(MonthlyReport::query()->count())->toBe(1);
});

test('monthly report store validation rejects invalid inputs and non-scalar payloads cleanly', function (array $overrides, string $errorField, string $expectedMessage) {
    $admin = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['total_units' => 20]);

    $payload = array_merge([
        'property_id' => $property->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 18,
        'rent_received' => 30_000_000,
        'arrears' => 1_000_000,
        'notes' => 'Valid',
    ], $overrides);

    $this->actingAs($admin)
        ->post(route('reports.store'), $payload)
        ->assertSessionHasErrors([$errorField => $expectedMessage]);
})->with([
    'missing property' => [['property_id' => ''], 'property_id', 'Properti wajib dipilih.'],
    'non-existent property' => [['property_id' => 999999], 'property_id', 'Properti yang dipilih tidak ditemukan.'],
    'array property id' => [['property_id' => [1]], 'property_id', 'Properti yang dipilih tidak valid.'],
    'month below range' => [['period_month' => 0], 'period_month', 'Bulan Periode Laporan harus antara 1 sampai 12.'],
    'month above range' => [['period_month' => 13], 'period_month', 'Bulan Periode Laporan harus antara 1 sampai 12.'],
    'year below range' => [['period_year' => 1999], 'period_year', 'Tahun Periode Laporan harus antara 2000 sampai 2100.'],
    'year above range' => [['period_year' => 2101], 'period_year', 'Tahun Periode Laporan harus antara 2000 sampai 2100.'],
    'array period year' => [['period_year' => ['2026']], 'period_year', 'Tahun Periode Laporan harus berupa bilangan bulat.'],
    'negative occupied units' => [['occupied_units' => -1], 'occupied_units', 'Unit Terisi tidak boleh kurang dari 0.'],
    'occupied units above total' => [['occupied_units' => 21], 'occupied_units', 'Unit Terisi tidak boleh melebihi Total Unit Properti (20 Unit).'],
    'decimal occupied units' => [['occupied_units' => '10.5'], 'occupied_units', 'Unit Terisi harus berupa bilangan bulat tanpa desimal.'],
    'negative rent received' => [['rent_received' => -1000], 'rent_received', 'Sewa Diterima minimal Rp 0.'],
    'decimal rent received' => [['rent_received' => '15000000.5'], 'rent_received', 'Sewa Diterima harus berupa nominal bulat tanpa desimal.'],
    'negative arrears' => [['arrears' => -500], 'arrears', 'Tunggakan minimal Rp 0.'],
    'decimal arrears' => [['arrears' => '500000.25'], 'arrears', 'Tunggakan harus berupa nominal bulat tanpa desimal.'],
    'notes exceed max length' => [['notes' => str_repeat('a', 2001)], 'notes', 'Catatan tidak boleh lebih dari 2000 karakter.'],
]);

test('property admin can update a draft report including keeping same period and updates updated_by', function () {
    $creator = User::factory()->propertyAdmin()->create();
    $editor = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['total_units' => 20]);

    $report = MonthlyReport::factory()
        ->for($property)
        ->byStaff($creator)
        ->draft()
        ->forPeriod(12, 2026)
        ->create([
            'occupied_units' => 15,
            'rent_received' => 25_000_000,
            'arrears' => 500_000,
            'notes' => 'Catatan awal',
        ]);

    $this->actingAs($editor)
        ->get(route('reports.edit', $report))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/edit')
            ->where('report.id', $report->id)
            ->has('existing_periods', 0)
        );

    $this->actingAs($editor)
        ->put(route('reports.update', $report), [
            'property_id' => $property->id,
            'period_month' => 12,
            'period_year' => 2026,
            'occupied_units' => 18,
            'rent_received' => 32_500_000,
            'arrears' => 0,
            'notes' => 'Catatan diperbarui',
            'status' => 'final',
        ])
        ->assertRedirect(route('reports.show', $report))
        ->assertInertiaFlash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil diperbarui.',
        ]);

    $fresh = $report->fresh();

    expect($fresh)->not->toBeNull()
        ->and($fresh?->occupied_units)->toBe(18)
        ->and($fresh?->rent_received)->toBe(32_500_000)
        ->and($fresh?->arrears)->toBe(0)
        ->and($fresh?->notes)->toBe('Catatan diperbarui')
        ->and($fresh?->status)->toBe(ReportStatus::Draft)
        ->and($fresh?->created_by)->toBe($creator->id)
        ->and($fresh?->updated_by)->toBe($editor->id)
        ->and($fresh?->finalized_at)->toBeNull();
});

test('updating a draft report to a period already used by another report fails validation', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['total_units' => 20]);

    MonthlyReport::factory()->for($property)->forPeriod(11, 2026)->create();
    $decReport = MonthlyReport::factory()->for($property)->draft()->forPeriod(12, 2026)->create();

    $this->actingAs($admin)
        ->put(route('reports.update', $decReport), [
            'property_id' => $property->id,
            'period_month' => 11,
            'period_year' => 2026,
            'occupied_units' => 18,
            'rent_received' => 30_000_000,
            'arrears' => 0,
            'notes' => null,
        ])
        ->assertSessionHasErrors([
            'period_month' => 'Laporan Bulanan untuk Properti dan Periode Laporan tersebut sudah ada.',
        ]);
});

test('property admin can delete a draft report and preserves index filters when deleted from list', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $report = MonthlyReport::factory()->draft()->create();

    $filteredUrl = route('reports.index', ['status' => 'draft', 'period_year' => 2026]);

    $this->actingAs($admin)
        ->from($filteredUrl)
        ->delete(route('reports.destroy', $report))
        ->assertRedirect($filteredUrl)
        ->assertInertiaFlash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil dihapus.',
        ]);

    $this->assertDatabaseMissing('monthly_reports', ['id' => $report->id]);
});

test('deleting a draft report from show page redirects to reports index', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $report = MonthlyReport::factory()->draft()->create();

    $this->actingAs($admin)
        ->from(route('reports.show', $report))
        ->delete(route('reports.destroy', $report))
        ->assertRedirect(route('reports.index'))
        ->assertInertiaFlash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil dihapus.',
        ]);

    $this->assertDatabaseMissing('monthly_reports', ['id' => $report->id]);
});

test('operations manager receives 403 on all write endpoints', function () {
    $manager = User::factory()->operationsManager()->create();
    $property = Property::factory()->create(['total_units' => 20]);
    $report = MonthlyReport::factory()->for($property)->draft()->create();

    $this->actingAs($manager)->get(route('reports.create'))->assertForbidden();
    $this->actingAs($manager)->post(route('reports.store'), [
        'property_id' => $property->id,
        'period_month' => 1,
        'period_year' => 2027,
        'occupied_units' => 10,
        'rent_received' => 10_000_000,
        'arrears' => 0,
    ])->assertForbidden();
    $this->actingAs($manager)->get(route('reports.edit', $report))->assertForbidden();
    $this->actingAs($manager)->put(route('reports.update', $report), [
        'property_id' => $property->id,
        'period_month' => $report->period_month,
        'period_year' => $report->period_year,
        'occupied_units' => 10,
        'rent_received' => 10_000_000,
        'arrears' => 0,
    ])->assertForbidden();
    $this->actingAs($manager)->delete(route('reports.destroy', $report))->assertForbidden();

    $this->assertDatabaseHas('monthly_reports', ['id' => $report->id]);
});

test('finalized monthly reports cannot be edited or deleted even by property admin', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['total_units' => 20]);
    $report = MonthlyReport::factory()->for($property)->finalized()->create();

    $this->actingAs($admin)->get(route('reports.edit', $report))->assertForbidden();
    $this->actingAs($admin)->put(route('reports.update', $report), [
        'property_id' => $property->id,
        'period_month' => $report->period_month,
        'period_year' => $report->period_year,
        'occupied_units' => 10,
        'rent_received' => 10_000_000,
        'arrears' => 0,
    ])->assertForbidden();
    $this->actingAs($admin)->delete(route('reports.destroy', $report))->assertForbidden();

    $this->assertDatabaseHas('monthly_reports', ['id' => $report->id]);
});
