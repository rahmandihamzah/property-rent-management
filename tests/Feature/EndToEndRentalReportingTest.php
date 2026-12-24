<?php

use App\Enums\ReportStatus;
use App\Models\MonthlyReport;
use App\Models\Property;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\PropertySeeder;
use Database\Seeders\StaffSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->travelTo(CarbonImmutable::create(2026, 12, 24, 14, 0, 0));
});

function findReportByPeriod(int $propertyId, int $month, int $year): MonthlyReport
{
    return MonthlyReport::query()
        ->where('property_id', $propertyId)
        ->where('period_month', $month)
        ->where('period_year', $year)
        ->firstOrFail();
}

test('property admin completes full lifecycle from login through draft CRUD, finalize, dashboard, reopen, edit, and delete', function () {
    $this->seed([StaffSeeder::class, PropertySeeder::class]);

    $griyaBintaro = Property::query()->where('name', 'Griya Bintaro')->firstOrFail();
    $kosMargonda = Property::query()->where('name', 'Kos Margonda')->firstOrFail();
    $apartemenBsd = Property::query()->where('name', 'Apartemen BSD')->firstOrFail();

    $this->get('/')
        ->assertRedirect(route('login'));

    $this->post(route('login.store'), [
        'email' => 'rina@teduhproperti.id',
        'password' => 'password',
    ])->assertRedirect(route('dashboard', absolute: false));

    $admin = User::query()->where('email', 'rina@teduhproperti.id')->firstOrFail();
    $this->assertAuthenticatedAs($admin);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('period.month', 12)
            ->where('period.year', 2026)
            ->where('metrics.total_properties', 3)
            ->where('metrics.final_properties_count', 0)
            ->where('metrics.total_rent_received', null)
            ->where('metrics.total_arrears', null)
            ->where('metrics.occupancy_rate', null)
            ->where('drafts.total_count', 0)
            ->has('property_summaries', 3)
            ->where('property_summaries.0.property_name', 'Griya Bintaro')
            ->where('property_summaries.0.report_state', 'missing')
            ->where('property_summaries.0.status_label', 'Belum Dilaporkan')
            ->where('property_summaries.1.property_name', 'Kos Margonda')
            ->where('property_summaries.1.report_state', 'missing')
            ->where('property_summaries.1.status_label', 'Belum Dilaporkan')
            ->where('property_summaries.2.property_name', 'Apartemen BSD')
            ->where('property_summaries.2.report_state', 'missing')
            ->where('property_summaries.2.status_label', 'Belum Dilaporkan')
        );

    $this->get(route('reports.create'))->assertOk();

    $griyaDecPayload = [
        'property_id' => $griyaBintaro->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 17,
        'rent_received' => 30_000_000,
        'arrears' => 1_500_000,
        'notes' => 'Catatan awal Griya Bintaro.',
    ];

    $apartemenDecPayload = [
        'property_id' => $apartemenBsd->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 14,
        'rent_received' => 40_000_000,
        'arrears' => 4_500_000,
        'notes' => 'Catatan awal Apartemen BSD.',
    ];

    $kosDecPayload = [
        'property_id' => $kosMargonda->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 31,
        'rent_received' => 46_500_000,
        'arrears' => 3_000_000,
        'notes' => 'Menunggu konfirmasi penjaga.',
    ];

    $griyaNovPayload = [
        'property_id' => $griyaBintaro->id,
        'period_month' => 11,
        'period_year' => 2026,
        'occupied_units' => 17,
        'rent_received' => 30_600_000,
        'arrears' => 1_800_000,
        'notes' => 'Laporan bulan sebelumnya.',
    ];

    foreach ([$griyaDecPayload, $apartemenDecPayload, $kosDecPayload, $griyaNovPayload] as $payload) {
        $this->post(route('reports.store'), $payload)
            ->assertRedirect(route('reports.index'));

        $this->assertDatabaseHas('monthly_reports', [
            ...$payload,
            'status' => ReportStatus::Draft->value,
            'finalized_at' => null,
            'created_by' => $admin->id,
        ]);
    }

    $griyaDec = findReportByPeriod($griyaBintaro->id, 12, 2026);
    $apartemenDec = findReportByPeriod($apartemenBsd->id, 12, 2026);
    $kosDec = findReportByPeriod($kosMargonda->id, 12, 2026);

    $this->get(route('reports.index'))->assertOk();
    $this->get(route('reports.show', $griyaDec))->assertOk();
    $this->get(route('reports.edit', $griyaDec))->assertOk();

    $this->get(route('dashboard', ['period_month' => 12, 'period_year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('metrics.final_properties_count', 0)
            ->where('metrics.total_rent_received', null)
            ->where('metrics.total_arrears', null)
            ->where('metrics.occupancy_rate', null)
            ->where('drafts.total_count', 4)
            ->where('drafts.selected_period_count', 3)
            ->where('drafts.other_periods_count', 1)
            ->where('property_summaries.0.report_state', 'draft')
            ->where('property_summaries.0.status_label', 'Masih Draft')
            ->where('property_summaries.1.report_state', 'draft')
            ->where('property_summaries.1.status_label', 'Masih Draft')
            ->where('property_summaries.2.report_state', 'draft')
            ->where('property_summaries.2.status_label', 'Masih Draft')
        );

    $updatedGriyaDecPayload = [
        ...$griyaDecPayload,
        'occupied_units' => 18,
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
        'notes' => 'Catatan diperbarui sebelum finalisasi.',
    ];

    $this->put(route('reports.update', $griyaDec), $updatedGriyaDecPayload)
        ->assertRedirect(route('reports.show', $griyaDec));

    $this->assertDatabaseHas('monthly_reports', [
        'id' => $griyaDec->id,
        ...$updatedGriyaDecPayload,
        'status' => ReportStatus::Draft->value,
        'updated_by' => $admin->id,
    ]);

    $this->post(route('reports.finalize', $griyaDec))->assertRedirect();
    $this->post(route('reports.finalize', $apartemenDec))->assertRedirect();

    $finalizedGriya = $griyaDec->fresh();
    expect($finalizedGriya)->not->toBeNull()
        ->and($finalizedGriya?->status)->toBe(ReportStatus::Final)
        ->and($finalizedGriya?->finalized_at?->toIso8601String())->toBe('2026-12-24T14:00:00+00:00');

    $finalizedApartemen = $apartemenDec->fresh();
    expect($finalizedApartemen)->not->toBeNull()
        ->and($finalizedApartemen?->status)->toBe(ReportStatus::Final)
        ->and($finalizedApartemen?->finalized_at?->toIso8601String())->toBe('2026-12-24T14:00:00+00:00');

    $this->get(route('reports.edit', $griyaDec))->assertForbidden();

    $this->put(route('reports.update', $griyaDec), [
        ...$updatedGriyaDecPayload,
        'occupied_units' => 19,
        'rent_received' => 35_000_000,
        'arrears' => 0,
        'notes' => 'Percobaan ubah laporan final.',
    ])->assertForbidden();

    $this->delete(route('reports.destroy', $griyaDec))->assertForbidden();

    $this->assertDatabaseHas('monthly_reports', [
        'id' => $griyaDec->id,
        ...$updatedGriyaDecPayload,
        'status' => ReportStatus::Final->value,
    ]);

    $this->get(route('dashboard', ['period_month' => 12, 'period_year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('metrics.total_properties', 3)
            ->where('metrics.final_properties_count', 2)
            ->where('metrics.total_rent_received', 72_500_000)
            ->where('metrics.total_arrears', 6_500_000)
            ->where('metrics.occupancy_rate', 88.9)
            ->where('metrics.final_occupied_units', 32)
            ->where('metrics.final_total_units', 36)
            ->where('drafts.total_count', 2)
            ->where('drafts.selected_period_count', 1)
            ->where('drafts.other_periods_count', 1)
            ->where('property_summaries.0.property_name', 'Griya Bintaro')
            ->where('property_summaries.0.report_state', 'final')
            ->where('property_summaries.0.occupied_units', 18)
            ->where('property_summaries.0.occupancy_rate', 90)
            ->where('property_summaries.0.rent_received', 32_500_000)
            ->where('property_summaries.0.arrears', 2_000_000)
            ->where('property_summaries.1.property_name', 'Kos Margonda')
            ->where('property_summaries.1.report_state', 'draft')
            ->where('property_summaries.1.status_label', 'Masih Draft')
            ->where('property_summaries.1.occupied_units', null)
            ->where('property_summaries.1.occupancy_rate', null)
            ->where('property_summaries.1.rent_received', null)
            ->where('property_summaries.1.arrears', null)
            ->where('property_summaries.2.property_name', 'Apartemen BSD')
            ->where('property_summaries.2.report_state', 'final')
            ->where('property_summaries.2.occupied_units', 14)
            ->where('property_summaries.2.occupancy_rate', 87.5)
            ->where('property_summaries.2.rent_received', 40_000_000)
            ->where('property_summaries.2.arrears', 4_500_000)
        );

    $this->post(route('reports.reopen', $apartemenDec))->assertRedirect();

    $reopenedApartemen = $apartemenDec->fresh();
    expect($reopenedApartemen)->not->toBeNull()
        ->and($reopenedApartemen?->status)->toBe(ReportStatus::Draft)
        ->and($reopenedApartemen?->finalized_at)->toBeNull();

    $this->get(route('dashboard', ['period_month' => 12, 'period_year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('metrics.final_properties_count', 1)
            ->where('metrics.total_rent_received', 32_500_000)
            ->where('metrics.total_arrears', 2_000_000)
            ->where('metrics.occupancy_rate', 90)
            ->where('drafts.total_count', 3)
            ->where('drafts.selected_period_count', 2)
            ->where('drafts.other_periods_count', 1)
        );

    $updatedApartemenPayload = [
        ...$apartemenDecPayload,
        'occupied_units' => 15,
        'rent_received' => 42_000_000,
        'arrears' => 2_500_000,
        'notes' => 'Koreksi setelah dibuka kembali.',
    ];

    $this->put(route('reports.update', $apartemenDec), $updatedApartemenPayload)
        ->assertRedirect(route('reports.show', $apartemenDec));

    $this->assertDatabaseHas('monthly_reports', [
        'id' => $apartemenDec->id,
        ...$updatedApartemenPayload,
        'status' => ReportStatus::Draft->value,
    ]);

    $this->delete(route('reports.destroy', $apartemenDec))
        ->assertRedirect(route('reports.index'));

    $this->assertModelMissing($apartemenDec);
    $this->assertModelExists($kosDec);

    $this->post(route('logout'))->assertRedirect(route('home'));
    $this->assertGuest();
});

test('operations manager has read-only access and receives 403 on all report mutation endpoints without modifying data', function () {
    $this->seed([StaffSeeder::class, PropertySeeder::class]);

    $griyaBintaro = Property::query()->where('name', 'Griya Bintaro')->firstOrFail();
    $apartemenBsd = Property::query()->where('name', 'Apartemen BSD')->firstOrFail();
    $admin = User::query()->where('email', 'rina@teduhproperti.id')->firstOrFail();

    $draftReport = MonthlyReport::factory()
        ->for($griyaBintaro)
        ->draft()
        ->byStaff($admin)
        ->create([
            'period_month' => 12,
            'period_year' => 2026,
            'occupied_units' => 16,
            'rent_received' => 28_000_000,
            'arrears' => 1_000_000,
            'notes' => 'Catatan awal admin.',
        ]);

    $finalReport = MonthlyReport::factory()
        ->for($apartemenBsd)
        ->finalized()
        ->byStaff($admin)
        ->create([
            'period_month' => 12,
            'period_year' => 2026,
        ]);

    $this->post(route('login.store'), [
        'email' => 'budi@teduhproperti.id',
        'password' => 'password',
    ])->assertRedirect(route('dashboard', absolute: false));

    $manager = User::query()->where('email', 'budi@teduhproperti.id')->firstOrFail();
    $this->assertAuthenticatedAs($manager);

    $this->get(route('dashboard'))->assertOk();
    $this->get(route('profile.edit'))->assertOk();

    $this->get(route('reports.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/index')
            ->has('reports.data', 2)
            ->where('reports.data.0.can_edit', false)
            ->where('reports.data.0.can_delete', false)
            ->where('reports.data.0.can_finalize', false)
            ->where('reports.data.0.can_reopen', false)
            ->where('reports.data.1.can_edit', false)
            ->where('reports.data.1.can_delete', false)
            ->where('reports.data.1.can_finalize', false)
            ->where('reports.data.1.can_reopen', false)
        );

    $this->get(route('reports.show', $draftReport))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/show')
            ->where('report.can_edit', false)
            ->where('report.can_delete', false)
            ->where('report.can_finalize', false)
            ->where('report.can_reopen', false)
        );

    $this->get(route('reports.show', $finalReport))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('reports/show')
            ->where('report.can_edit', false)
            ->where('report.can_delete', false)
            ->where('report.can_finalize', false)
            ->where('report.can_reopen', false)
        );

    $this->get(route('reports.create'))->assertForbidden();
    $this->post(route('reports.store'), [
        'property_id' => $griyaBintaro->id,
        'period_month' => 11,
        'period_year' => 2026,
        'occupied_units' => 15,
        'rent_received' => 25_000_000,
        'arrears' => 0,
        'notes' => 'Tidak boleh dibuat oleh Manajer.',
    ])->assertForbidden();

    $this->get(route('reports.edit', $draftReport))->assertForbidden();
    $this->put(route('reports.update', $draftReport), [
        'property_id' => $griyaBintaro->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 19,
        'rent_received' => 33_000_000,
        'arrears' => 0,
        'notes' => 'Tidak boleh diubah oleh Manajer.',
    ])->assertForbidden();

    $this->delete(route('reports.destroy', $draftReport))->assertForbidden();
    $this->post(route('reports.finalize', $draftReport))->assertForbidden();
    $this->post(route('reports.reopen', $finalReport))->assertForbidden();

    expect(MonthlyReport::query()->count())->toBe(2);

    $this->assertDatabaseHas('monthly_reports', [
        'id' => $draftReport->id,
        'occupied_units' => 16,
        'rent_received' => 28_000_000,
        'arrears' => 1_000_000,
        'notes' => 'Catatan awal admin.',
        'status' => ReportStatus::Draft->value,
    ]);

    $this->assertDatabaseHas('monthly_reports', [
        'id' => $finalReport->id,
        'status' => ReportStatus::Final->value,
    ]);
});
