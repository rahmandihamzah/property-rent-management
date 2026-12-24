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

test('guests are redirected to login for finalize and reopen routes', function () {
    $draft = MonthlyReport::factory()->draft()->create();
    $final = MonthlyReport::factory()->finalized()->create();

    $this->post(route('reports.finalize', $draft))->assertRedirect(route('login'));
    $this->post(route('reports.reopen', $final))->assertRedirect(route('login'));
});

test('property admin can finalize a draft report and stamps finalized_at and updated_by', function () {
    $creator = User::factory()->propertyAdmin()->create();
    $actor = User::factory()->propertyAdmin()->create();
    $report = MonthlyReport::factory()->draft()->byStaff($creator)->create();

    $this->actingAs($actor)
        ->from(route('reports.show', $report))
        ->post(route('reports.finalize', $report))
        ->assertRedirect(route('reports.show', $report))
        ->assertInertiaFlash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil difinalisasi dan dikunci.',
        ]);

    $fresh = $report->fresh();

    expect($fresh)->not->toBeNull()
        ->and($fresh?->status)->toBe(ReportStatus::Final)
        ->and($fresh?->created_by)->toBe($creator->id)
        ->and($fresh?->updated_by)->toBe($actor->id)
        ->and($fresh?->finalized_at?->toIso8601String())->toBe('2026-12-24T14:00:00+00:00');
});

test('property admin can reopen a final report to draft and clears finalized_at', function () {
    $creator = User::factory()->propertyAdmin()->create();
    $actor = User::factory()->propertyAdmin()->create();
    $finalizedAt = CarbonImmutable::create(2026, 12, 22, 10, 5, 0);
    $report = MonthlyReport::factory()->finalized($finalizedAt)->byStaff($creator)->create();

    $this->actingAs($actor)
        ->from(route('reports.show', $report))
        ->post(route('reports.reopen', $report))
        ->assertRedirect(route('reports.show', $report))
        ->assertInertiaFlash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil dibuka kembali ke status Draft.',
        ]);

    $fresh = $report->fresh();

    expect($fresh)->not->toBeNull()
        ->and($fresh?->status)->toBe(ReportStatus::Draft)
        ->and($fresh?->created_by)->toBe($creator->id)
        ->and($fresh?->updated_by)->toBe($actor->id)
        ->and($fresh?->finalized_at)->toBeNull();
});

test('re-finalizing a reopened draft stamps a new finalized_at timestamp', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $initialFinalizedAt = CarbonImmutable::create(2026, 12, 20, 9, 0, 0);
    $report = MonthlyReport::factory()->finalized($initialFinalizedAt)->byStaff($admin)->create();

    $this->actingAs($admin)->post(route('reports.reopen', $report))->assertRedirect();
    expect($report->fresh()?->finalized_at)->toBeNull();

    $refinalizedAt = CarbonImmutable::create(2026, 12, 25, 16, 30, 0);
    $this->travelTo($refinalizedAt);

    $this->actingAs($admin)->post(route('reports.finalize', $report))->assertRedirect();

    $fresh = $report->fresh();

    expect($fresh?->status)->toBe(ReportStatus::Final)
        ->and($fresh?->finalized_at?->toIso8601String())->toBe($refinalizedAt->toIso8601String());
});

test('final report locks edit and delete until reopened to draft', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $property = Property::factory()->create(['total_units' => 20]);
    $report = MonthlyReport::factory()->for($property)->finalized()->create([
        'occupied_units' => 18,
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
    ]);

    $payload = [
        'property_id' => $property->id,
        'period_month' => $report->period_month,
        'period_year' => $report->period_year,
        'occupied_units' => 19,
        'rent_received' => 34_000_000,
        'arrears' => 500_000,
        'notes' => 'Koreksi setelah dibuka kembali.',
    ];

    $this->actingAs($admin)->get(route('reports.edit', $report))->assertForbidden();
    $this->actingAs($admin)->put(route('reports.update', $report), $payload)->assertForbidden();
    $this->actingAs($admin)->delete(route('reports.destroy', $report))->assertForbidden();

    $lockedFresh = $report->fresh();

    expect($lockedFresh?->occupied_units)->toBe(18)
        ->and($lockedFresh?->rent_received)->toBe(32_500_000);

    $this->actingAs($admin)->post(route('reports.reopen', $report))->assertRedirect();

    $this->actingAs($admin)->put(route('reports.update', $report), $payload)->assertRedirect(route('reports.show', $report));

    $updatedFresh = $report->fresh();

    expect($updatedFresh?->occupied_units)->toBe(19)
        ->and($updatedFresh?->rent_received)->toBe(34_000_000)
        ->and($updatedFresh?->status)->toBe(ReportStatus::Draft);

    $this->actingAs($admin)->delete(route('reports.destroy', $report))->assertRedirect(route('reports.index'));
    $this->assertDatabaseMissing('monthly_reports', ['id' => $report->id]);
});

test('invalid lifecycle transitions return 403 and preserve existing state', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $originalFinalizedAt = CarbonImmutable::create(2026, 12, 22, 10, 5, 0);

    $final = MonthlyReport::factory()->finalized($originalFinalizedAt)->create();
    $draft = MonthlyReport::factory()->draft()->create();

    $this->actingAs($admin)->post(route('reports.finalize', $final))->assertForbidden();
    $this->actingAs($admin)->post(route('reports.reopen', $draft))->assertForbidden();

    $finalFresh = $final->fresh();
    $draftFresh = $draft->fresh();

    expect($finalFresh?->status)->toBe(ReportStatus::Final)
        ->and($finalFresh?->finalized_at?->toIso8601String())->toBe($originalFinalizedAt->toIso8601String())
        ->and($finalFresh?->updated_by)->toBe($final->updated_by);

    expect($draftFresh?->status)->toBe(ReportStatus::Draft)
        ->and($draftFresh?->finalized_at)->toBeNull()
        ->and($draftFresh?->updated_by)->toBe($draft->updated_by);
});

test('operations manager receives 403 on finalize and reopen for both statuses', function () {
    $manager = User::factory()->operationsManager()->create();
    $draft = MonthlyReport::factory()->draft()->create();
    $final = MonthlyReport::factory()->finalized()->create();

    $this->actingAs($manager)->post(route('reports.finalize', $draft))->assertForbidden();
    $this->actingAs($manager)->post(route('reports.finalize', $final))->assertForbidden();
    $this->actingAs($manager)->post(route('reports.reopen', $draft))->assertForbidden();
    $this->actingAs($manager)->post(route('reports.reopen', $final))->assertForbidden();

    $draftFresh = $draft->fresh();
    $finalFresh = $final->fresh();

    expect($draftFresh?->status)->toBe(ReportStatus::Draft)
        ->and($draftFresh?->finalized_at)->toBeNull()
        ->and($draftFresh?->updated_by)->toBe($draft->updated_by);

    expect($finalFresh?->status)->toBe(ReportStatus::Final)
        ->and($finalFresh?->finalized_at?->toIso8601String())->toBe($final->finalized_at?->toIso8601String())
        ->and($finalFresh?->updated_by)->toBe($final->updated_by);
});

test('index and show expose accurate can_finalize and can_reopen flags per role and status', function () {
    $admin = User::factory()->propertyAdmin()->create();
    $manager = User::factory()->operationsManager()->create();
    $property = Property::factory()->create();

    $draft = MonthlyReport::factory()->for($property)->draft()->forPeriod(12, 2026)->create();
    $final = MonthlyReport::factory()->for($property)->finalized()->forPeriod(11, 2026)->create();

    $this->actingAs($admin)
        ->get(route('reports.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('reports.data.0.id', $draft->id)
            ->where('reports.data.0.can_finalize', true)
            ->where('reports.data.0.can_reopen', false)
            ->where('reports.data.1.id', $final->id)
            ->where('reports.data.1.can_finalize', false)
            ->where('reports.data.1.can_reopen', true)
        );

    $this->actingAs($admin)
        ->get(route('reports.show', $draft))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('report.can_finalize', true)
            ->where('report.can_reopen', false)
        );

    $this->actingAs($admin)
        ->get(route('reports.show', $final))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('report.can_finalize', false)
            ->where('report.can_reopen', true)
        );

    $this->actingAs($manager)
        ->get(route('reports.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('reports.data.0.can_finalize', false)
            ->where('reports.data.0.can_reopen', false)
            ->where('reports.data.1.can_finalize', false)
            ->where('reports.data.1.can_reopen', false)
        );

    $this->actingAs($manager)
        ->get(route('reports.show', $final))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('report.can_finalize', false)
            ->where('report.can_reopen', false)
        );
});
