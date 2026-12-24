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

    $this->post(route('reports.store'), [
        'property_id' => $griyaBintaro->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 18,
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
        'notes' => 'Catatan awal Griya Bintaro.',
    ])->assertRedirect(route('reports.index'));

    $this->post(route('reports.store'), [
        'property_id' => $apartemenBsd->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 14,
        'rent_received' => 40_000_000,
        'arrears' => 4_500_000,
        'notes' => 'Catatan awal Apartemen BSD.',
    ])->assertRedirect(route('reports.index'));

    $this->post(route('reports.store'), [
        'property_id' => $kosMargonda->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 31,
        'rent_received' => 46_500_000,
        'arrears' => 3_000_000,
        'notes' => 'Menunggu konfirmasi penjaga.',
    ])->assertRedirect(route('reports.index'));

    $this->post(route('reports.store'), [
        'property_id' => $griyaBintaro->id,
        'period_month' => 11,
        'period_year' => 2026,
        'occupied_units' => 17,
        'rent_received' => 30_600_000,
        'arrears' => 1_800_000,
        'notes' => 'Laporan bulan sebelumnya.',
    ])->assertRedirect(route('reports.index'));

    $griyaDec = MonthlyReport::query()
        ->where('property_id', $griyaBintaro->id)
        ->where('period_month', 12)
        ->where('period_year', 2026)
        ->firstOrFail();

    $apartemenDec = MonthlyReport::query()
        ->where('property_id', $apartemenBsd->id)
        ->where('period_month', 12)
        ->where('period_year', 2026)
        ->firstOrFail();

    $kosDec = MonthlyReport::query()
        ->where('property_id', $kosMargonda->id)
        ->where('period_month', 12)
        ->where('period_year', 2026)
        ->firstOrFail();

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

    $this->put(route('reports.update', $griyaDec), [
        'property_id' => $griyaBintaro->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 18,
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
        'notes' => 'Catatan diperbarui sebelum finalisasi.',
    ])->assertRedirect(route('reports.show', $griyaDec));

    expect($griyaDec->fresh()?->notes)->toBe('Catatan diperbarui sebelum finalisasi.');

    $this->post(route('reports.finalize', $griyaDec))->assertRedirect();
    $this->post(route('reports.finalize', $apartemenDec))->assertRedirect();

    expect($griyaDec->fresh()?->status)->toBe(ReportStatus::Final)
        ->and($griyaDec->fresh()?->finalized_at)->not->toBeNull()
        ->and($apartemenDec->fresh()?->status)->toBe(ReportStatus::Final)
        ->and($apartemenDec->fresh()?->finalized_at)->not->toBeNull();

    $this->put(route('reports.update', $griyaDec), [
        'property_id' => $griyaBintaro->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 19,
        'rent_received' => 35_000_000,
        'arrears' => 0,
        'notes' => 'Percobaan ubah laporan final.',
    ])->assertForbidden();

    $this->delete(route('reports.destroy', $griyaDec))->assertForbidden();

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

    expect($apartemenDec->fresh()?->status)->toBe(ReportStatus::Draft)
        ->and($apartemenDec->fresh()?->finalized_at)->toBeNull();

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

    $this->put(route('reports.update', $apartemenDec), [
        'property_id' => $apartemenBsd->id,
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 15,
        'rent_received' => 42_000_000,
        'arrears' => 2_500_000,
        'notes' => 'Koreksi setelah dibuka kembali.',
    ])->assertRedirect(route('reports.show', $apartemenDec));

    $this->delete(route('reports.destroy', $apartemenDec))
        ->assertRedirect(route('reports.index'));

    $this->assertModelMissing($apartemenDec);
    $this->assertModelExists($kosDec);
});

test('operations manager has read-only access and receives 403 on all report mutation endpoints', function () {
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

    expect($draftReport->fresh()?->status)->toBe(ReportStatus::Draft)
        ->and($finalReport->fresh()?->status)->toBe(ReportStatus::Final);
});
