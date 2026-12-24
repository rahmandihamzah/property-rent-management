<?php

use App\Models\MonthlyReport;
use App\Models\Property;
use App\Models\User;
use Carbon\CarbonImmutable;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->travelTo(CarbonImmutable::create(2026, 12, 24, 14, 0, 0));
});

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('both property admin and operations manager can visit the dashboard', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $manager = User::factory()->operationsManager()->create();

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->hasAll(['period', 'available_years', 'metrics', 'drafts', 'property_summaries'])
        );

    $this->actingAs($manager)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->hasAll(['period', 'available_years', 'metrics', 'drafts', 'property_summaries'])
        );
});

test('default period uses current month when current month has at least one report even if draft', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['total_units' => 20]);

    MonthlyReport::factory()->for($property)->finalized()->create([
        'period_month' => 11,
        'period_year' => 2026,
    ]);
    MonthlyReport::factory()->for($property)->draft()->create([
        'period_month' => 12,
        'period_year' => 2026,
    ]);

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('period.month', 12)
            ->where('period.year', 2026)
            ->where('period.is_fallback_period', false)
        );
});

test('default period falls back to latest period with a report when current month is empty', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['total_units' => 20]);

    MonthlyReport::factory()->for($property)->finalized()->create([
        'period_month' => 9,
        'period_year' => 2026,
    ]);
    MonthlyReport::factory()->for($property)->finalized()->create([
        'period_month' => 11,
        'period_year' => 2026,
    ]);

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('period.month', 11)
            ->where('period.year', 2026)
            ->where('period.is_fallback_period', true)
            ->where('available_years', [2026])
        );
});

test('default period stays on current month when no reports exist', function () {
    $admin = User::factory()->propertyAdmin()->create();

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('period.month', 12)
            ->where('period.year', 2026)
            ->where('period.is_fallback_period', false)
            ->where('available_years', [2026])
        );
});

test('explicit period query parameters filter the dashboard and invalid values are ignored', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['total_units' => 20]);

    MonthlyReport::factory()->for($property)->finalized()->create([
        'period_month' => 10,
        'period_year' => 2025,
        'occupied_units' => 15,
        'rent_received' => 25_000_000,
        'arrears' => 500_000,
    ]);
    MonthlyReport::factory()->for($property)->finalized()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 18,
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
    ]);

    $this->actingAs($admin)
        ->get(route('dashboard', ['period_month' => 10, 'period_year' => 2025]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('period.month', 10)
            ->where('period.year', 2025)
            ->where('period.is_fallback_period', false)
            ->where('metrics.total_rent_received', 25_000_000)
            ->where('metrics.total_arrears', 500_000)
            ->where('metrics.final_occupied_units', 15)
            ->where('metrics.final_total_units', 20)
            ->where('metrics.occupancy_rate', 75)
            ->where('available_years', [2026, 2025])
        );

    $this->actingAs($admin)
        ->get(route('dashboard', ['period_month' => 13, 'period_year' => 'invalid']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('period.month', 12)
            ->where('period.year', 2026)
            ->where('metrics.total_rent_received', 32_500_000)
        );

    $this->actingAs($admin)
        ->get(route('dashboard', ['period_month' => 13, 'period_year' => 2025]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('period.month', 12)
            ->where('period.year', 2026)
            ->where('metrics.total_rent_received', 32_500_000)
        );

    $this->actingAs($admin)
        ->get(route('dashboard', ['period_year' => 2025]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('period.month', 12)
            ->where('period.year', 2026)
            ->where('metrics.total_rent_received', 32_500_000)
        );
});

test('dashboard aggregates only final reports and computes weighted occupancy for partial finalization', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $griya = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    $bsd = Property::factory()->create(['name' => 'Apartemen BSD', 'total_units' => 16]);
    $margonda = Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);

    MonthlyReport::factory()->for($griya)->finalized()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 18,
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
    ]);
    MonthlyReport::factory()->for($bsd)->finalized()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 14,
        'rent_received' => 40_000_000,
        'arrears' => 4_500_000,
    ]);
    MonthlyReport::factory()->for($margonda)->draft()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 30,
        'rent_received' => 50_000_000,
        'arrears' => 1_000_000,
    ]);

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('metrics.total_properties', 3)
            ->where('metrics.final_properties_count', 2)
            ->where('metrics.total_rent_received', 72_500_000)
            ->where('metrics.total_arrears', 6_500_000)
            ->where('metrics.final_occupied_units', 32)
            ->where('metrics.final_total_units', 36)
            ->where('metrics.occupancy_rate', 88.9)
            ->where('drafts.total_count', 1)
            ->where('drafts.selected_period_count', 1)
            ->where('drafts.other_periods_count', 0)
        );
});

test('zero-final period returns null metrics instead of zero even when draft reports exist', function () {
    $manager = User::factory()->operationsManager()->create();
    $griya = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);
    Property::factory()->create(['name' => 'Apartemen BSD', 'total_units' => 16]);

    MonthlyReport::factory()->for($griya)->draft()->create([
        'period_month' => 1,
        'period_year' => 2027,
        'occupied_units' => 18,
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
    ]);

    $this->actingAs($manager)
        ->get(route('dashboard', ['period_month' => 1, 'period_year' => 2027]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('metrics.total_properties', 3)
            ->where('metrics.final_properties_count', 0)
            ->where('metrics.total_rent_received', null)
            ->where('metrics.total_arrears', null)
            ->where('metrics.occupancy_rate', null)
            ->where('metrics.final_occupied_units', 0)
            ->where('metrics.final_total_units', 0)
            ->where('drafts.total_count', 1)
            ->where('drafts.selected_period_count', 1)
            ->where('drafts.other_periods_count', 0)
        );
});

test('cross-period draft count includes drafts across all periods without altering final metrics', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $griya = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    $margonda = Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);
    $bsd = Property::factory()->create(['name' => 'Apartemen BSD', 'total_units' => 16]);

    MonthlyReport::factory()->for($griya)->finalized()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 20,
        'rent_received' => 30_000_000,
        'arrears' => 0,
    ]);
    $decemberDraft = MonthlyReport::factory()->for($margonda)->draft()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 10,
        'rent_received' => 10_000_000,
        'arrears' => 5_000_000,
    ]);
    MonthlyReport::factory()->for($bsd)->draft()->create([
        'period_month' => 11,
        'period_year' => 2026,
        'occupied_units' => 5,
        'rent_received' => 8_000_000,
        'arrears' => 1_000_000,
    ]);
    MonthlyReport::factory()->for($griya)->draft()->create([
        'period_month' => 10,
        'period_year' => 2026,
        'occupied_units' => 12,
        'rent_received' => 12_000_000,
        'arrears' => 0,
    ]);

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('metrics.final_properties_count', 1)
            ->where('metrics.total_rent_received', 30_000_000)
            ->where('metrics.total_arrears', 0)
            ->where('metrics.occupancy_rate', 100)
            ->where('drafts.total_count', 3)
            ->where('drafts.selected_period_count', 1)
            ->where('drafts.other_periods_count', 2)
        );

    $decemberDraft->update([
        'occupied_units' => 35,
        'rent_received' => 99_000_000,
        'arrears' => 25_000_000,
    ]);

    MonthlyReport::factory()->for($bsd)->draft()->create([
        'period_month' => 12,
        'period_year' => 2026,
    ]);

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('metrics.final_properties_count', 1)
            ->where('metrics.total_rent_received', 30_000_000)
            ->where('metrics.total_arrears', 0)
            ->where('metrics.occupancy_rate', 100)
            ->where('drafts.total_count', 4)
            ->where('drafts.selected_period_count', 2)
            ->where('drafts.other_periods_count', 2)
        );
});

test('property summaries return all three properties in id order with masked draft and missing metrics', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $griya = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    $margonda = Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);
    $bsd = Property::factory()->create(['name' => 'Apartemen BSD', 'total_units' => 16]);

    $griyaReport = MonthlyReport::factory()->for($griya)->finalized()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 18,
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
    ]);
    $margondaDraft = MonthlyReport::factory()->for($margonda)->draft()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 30,
        'rent_received' => 50_000_000,
        'arrears' => 1_000_000,
    ]);

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->has('property_summaries', 3)
            ->where('property_summaries.0', [
                'property_id' => $griya->id,
                'property_name' => 'Griya Bintaro',
                'total_units' => 20,
                'report_id' => $griyaReport->id,
                'report_state' => 'final',
                'status_label' => 'Final',
                'occupied_units' => 18,
                'occupancy_rate' => 90,
                'rent_received' => 32_500_000,
                'arrears' => 2_000_000,
            ])
            ->where('property_summaries.1', [
                'property_id' => $margonda->id,
                'property_name' => 'Kos Margonda',
                'total_units' => 36,
                'report_id' => $margondaDraft->id,
                'report_state' => 'draft',
                'status_label' => 'Masih Draft',
                'occupied_units' => null,
                'occupancy_rate' => null,
                'rent_received' => null,
                'arrears' => null,
            ])
            ->where('property_summaries.2', [
                'property_id' => $bsd->id,
                'property_name' => 'Apartemen BSD',
                'total_units' => 16,
                'report_id' => null,
                'report_state' => 'missing',
                'status_label' => 'Belum Dilaporkan',
                'occupied_units' => null,
                'occupancy_rate' => null,
                'rent_received' => null,
                'arrears' => null,
            ])
        );
});

test('property summaries show all three properties with null metrics when period has zero final reports', function () {
    $manager = User::factory()->operationsManager()->create();
    $griya = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    $margonda = Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);
    $bsd = Property::factory()->create(['name' => 'Apartemen BSD', 'total_units' => 16]);

    $this->actingAs($manager)
        ->get(route('dashboard', ['period_month' => 1, 'period_year' => 2027]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->has('property_summaries', 3)
            ->where('property_summaries.0.property_id', $griya->id)
            ->where('property_summaries.0.report_state', 'missing')
            ->where('property_summaries.0.status_label', 'Belum Dilaporkan')
            ->where('property_summaries.0.occupied_units', null)
            ->where('property_summaries.0.occupancy_rate', null)
            ->where('property_summaries.0.rent_received', null)
            ->where('property_summaries.0.arrears', null)
            ->where('property_summaries.1.property_id', $margonda->id)
            ->where('property_summaries.1.report_state', 'missing')
            ->where('property_summaries.2.property_id', $bsd->id)
            ->where('property_summaries.2.report_state', 'missing')
        );

    $draftReport = MonthlyReport::factory()->for($griya)->draft()->create([
        'period_month' => 1,
        'period_year' => 2027,
        'occupied_units' => 15,
        'rent_received' => 20_000_000,
        'arrears' => 500_000,
    ]);

    $this->actingAs($manager)
        ->get(route('dashboard', ['period_month' => 1, 'period_year' => 2027]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->has('property_summaries', 3)
            ->where('property_summaries.0.report_id', $draftReport->id)
            ->where('property_summaries.0.report_state', 'draft')
            ->where('property_summaries.0.status_label', 'Masih Draft')
            ->where('property_summaries.0.occupied_units', null)
            ->where('property_summaries.0.occupancy_rate', null)
            ->where('property_summaries.0.rent_received', null)
            ->where('property_summaries.0.arrears', null)
            ->where('property_summaries.1.report_state', 'missing')
            ->where('property_summaries.2.report_state', 'missing')
        );
});

test('property summaries preserve zero values and round occupancy rates on final reports', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $griya = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    $margonda = Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);
    $bsd = Property::factory()->create(['name' => 'Apartemen BSD', 'total_units' => 16]);

    MonthlyReport::factory()->for($griya)->finalized()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 0,
        'rent_received' => 0,
        'arrears' => 0,
    ]);
    MonthlyReport::factory()->for($margonda)->finalized()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 31,
        'rent_received' => 45_000_000,
        'arrears' => 0,
    ]);
    MonthlyReport::factory()->for($bsd)->finalized()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 16,
        'rent_received' => 48_000_000,
        'arrears' => 1_500_000,
    ]);

    $this->actingAs($admin)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('property_summaries.0.report_state', 'final')
            ->where('property_summaries.0.occupied_units', 0)
            ->where('property_summaries.0.occupancy_rate', 0)
            ->where('property_summaries.0.rent_received', 0)
            ->where('property_summaries.0.arrears', 0)
            ->where('property_summaries.1.occupied_units', 31)
            ->where('property_summaries.1.occupancy_rate', 86.1)
            ->where('property_summaries.2.occupied_units', 16)
            ->where('property_summaries.2.occupancy_rate', 100)
        );
});

test('property summaries update when a report transitions between draft and final and isolate other periods', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $griya = Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);
    $margonda = Property::factory()->create(['name' => 'Kos Margonda', 'total_units' => 36]);
    $bsd = Property::factory()->create(['name' => 'Apartemen BSD', 'total_units' => 16]);

    // Prior period final report should not leak into December 2026.
    MonthlyReport::factory()->for($bsd)->finalized()->create([
        'period_month' => 11,
        'period_year' => 2026,
        'occupied_units' => 14,
        'rent_received' => 40_000_000,
        'arrears' => 4_500_000,
    ]);

    $report = MonthlyReport::factory()->for($griya)->draft()->create([
        'period_month' => 12,
        'period_year' => 2026,
        'occupied_units' => 14,
        'rent_received' => 28_000_000,
        'arrears' => 1_200_000,
    ]);

    $this->actingAs($admin)
        ->get(route('dashboard', ['period_month' => 12, 'period_year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('property_summaries.0.report_state', 'draft')
            ->where('property_summaries.0.rent_received', null)
            ->where('property_summaries.1.report_state', 'missing')
            ->where('property_summaries.2.property_id', $bsd->id)
            ->where('property_summaries.2.report_state', 'missing')
            ->where('property_summaries.2.rent_received', null)
        );

    $report->markAsFinal($admin);

    $this->actingAs($admin)
        ->get(route('dashboard', ['period_month' => 12, 'period_year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('property_summaries.0.report_state', 'final')
            ->where('property_summaries.0.status_label', 'Final')
            ->where('property_summaries.0.occupied_units', 14)
            ->where('property_summaries.0.occupancy_rate', 70)
            ->where('property_summaries.0.rent_received', 28_000_000)
            ->where('property_summaries.0.arrears', 1_200_000)
            ->where('property_summaries.1.report_state', 'missing')
            ->where('property_summaries.2.report_state', 'missing')
        );

    $report->reopenAsDraft($admin);

    $this->actingAs($admin)
        ->get(route('dashboard', ['period_month' => 12, 'period_year' => 2026]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('property_summaries.0.report_state', 'draft')
            ->where('property_summaries.0.status_label', 'Masih Draft')
            ->where('property_summaries.0.occupied_units', null)
            ->where('property_summaries.0.occupancy_rate', null)
            ->where('property_summaries.0.rent_received', null)
            ->where('property_summaries.0.arrears', null)
        );
});
