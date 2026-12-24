<?php

use App\Enums\ReportStatus;
use App\Models\MonthlyReport;
use App\Models\Property;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\PropertySeeder;
use Illuminate\Database\QueryException;
use Illuminate\Database\UniqueConstraintViolationException;

test('property seeder seeds the 3 properties idempotently with expected unit capacities', function () {
    $this->seed(PropertySeeder::class);
    $this->seed(PropertySeeder::class);

    $properties = Property::query()->orderBy('name')->get();

    expect($properties)->toHaveCount(3)
        ->and($properties->pluck('total_units', 'name')->all())->toBe([
            'Apartemen BSD' => 16,
            'Griya Bintaro' => 20,
            'Kos Margonda' => 36,
        ])
        ->and($properties->sum('total_units'))->toBe(72);
});

test('database seeder seeds both staff and the 3 properties', function () {
    $this->seed(DatabaseSeeder::class);

    expect(User::query()->count())->toBe(2)
        ->and(Property::query()->count())->toBe(3);
});

test('property name must be unique', function () {
    Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);

    expect(fn () => Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 25]))
        ->toThrow(UniqueConstraintViolationException::class);
});

test('monthly report factory defaults to draft with integer casts and valid relationships', function () {
    $unsavedReport = new MonthlyReport;
    expect($unsavedReport->status)->toBe(ReportStatus::Draft);

    $report = MonthlyReport::factory()->create([
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
    ]);

    expect($report->status)->toBe(ReportStatus::Draft)
        ->and($report->status->label())->toBe('Draft')
        ->and($report->status->isDraft())->toBeTrue()
        ->and($report->status->isFinal())->toBeFalse()
        ->and($report->isDraft())->toBeTrue()
        ->and($report->isFinal())->toBeFalse()
        ->and($report->finalized_at)->toBeNull()
        ->and($report->period_month)->toBeInt()
        ->and($report->period_year)->toBeInt()
        ->and($report->occupied_units)->toBeInt()
        ->and($report->rent_received)->toBe(32_500_000)->toBeInt()
        ->and($report->arrears)->toBe(2_000_000)->toBeInt()
        ->and($report->property)->toBeInstanceOf(Property::class)
        ->and($report->property->total_units)->toBeInt()
        ->and($report->creator)->toBeInstanceOf(User::class)
        ->and($report->updater)->toBeInstanceOf(User::class)
        ->and($report->updater->is($report->creator))->toBeTrue()
        ->and($report->property->monthlyReports->pluck('id')->all())->toBe([$report->id]);
});

test('monthly report finalized state sets final status and finalized_at timestamp', function () {
    $finalizedAt = CarbonImmutable::create(2026, 12, 22, 10, 5, 0);

    $report = MonthlyReport::factory()->finalized($finalizedAt)->create();

    expect($report->status)->toBe(ReportStatus::Final)
        ->and($report->status->label())->toBe('Final')
        ->and($report->status->isFinal())->toBeTrue()
        ->and($report->status->isDraft())->toBeFalse()
        ->and($report->isFinal())->toBeTrue()
        ->and($report->isDraft())->toBeFalse()
        ->and($report->finalized_at)->toBeInstanceOf(CarbonImmutable::class)
        ->and($report->finalized_at?->equalTo($finalizedAt))->toBeTrue();
});

test('monthly report enforces unique constraint per property, month, and year', function () {
    $property = Property::factory()->create();
    $otherProperty = Property::factory()->create();

    MonthlyReport::factory()->forPeriod(12, 2026)->create(['property_id' => $property->id]);

    // Different month and different property for same period are allowed.
    MonthlyReport::factory()->forPeriod(11, 2026)->create(['property_id' => $property->id]);
    MonthlyReport::factory()->forPeriod(12, 2025)->create(['property_id' => $property->id]);
    MonthlyReport::factory()->forPeriod(12, 2026)->create(['property_id' => $otherProperty->id]);

    expect(MonthlyReport::query()->count())->toBe(4);

    // Duplicate (property_id, period_month, period_year) is rejected by database constraint.
    expect(fn () => MonthlyReport::factory()->forPeriod(12, 2026)->create(['property_id' => $property->id]))
        ->toThrow(UniqueConstraintViolationException::class);
});

test('monthly report scopes filter by status, period, and latest period ordering', function () {
    $propertyA = Property::factory()->create();
    $propertyB = Property::factory()->create();

    $oldFinal = MonthlyReport::factory()->finalized()->forPeriod(10, 2025)->create(['property_id' => $propertyA->id]);
    $novDraft = MonthlyReport::factory()->draft()->forPeriod(11, 2026)->create(['property_id' => $propertyA->id]);
    $decDraft = MonthlyReport::factory()->draft()->forPeriod(12, 2026)->create(['property_id' => $propertyA->id]);
    $decFinal = MonthlyReport::factory()->finalized()->forPeriod(12, 2026)->create(['property_id' => $propertyB->id]);

    expect(MonthlyReport::query()->draft()->pluck('id')->all())
        ->toEqualCanonicalizing([$novDraft->id, $decDraft->id])
        ->and(MonthlyReport::query()->finalized()->pluck('id')->all())
        ->toEqualCanonicalizing([$oldFinal->id, $decFinal->id])
        ->and(MonthlyReport::query()->forPeriod(12, 2026)->pluck('id')->all())
        ->toEqualCanonicalizing([$decDraft->id, $decFinal->id])
        ->and(MonthlyReport::query()->latestPeriod()->pluck('id')->all())
        ->toBe([$decFinal->id, $decDraft->id, $novDraft->id, $oldFinal->id]);
});

test('monthly report audit columns persist creator and distinct updater', function () {
    $creator = User::factory()->propertyAdmin()->create(['name' => 'Rina Wijaya']);
    $updater = User::factory()->propertyAdmin()->create(['name' => 'Sari Lestari']);
    $finalizedAt = CarbonImmutable::create(2026, 12, 24, 15, 30, 0);

    $report = MonthlyReport::factory()
        ->byStaff($creator)
        ->forPeriod(12, 2026)
        ->create();

    $report->update([
        'updated_by' => $updater->id,
        'status' => ReportStatus::Final,
        'finalized_at' => $finalizedAt,
    ]);

    $fresh = $report->fresh();

    expect($fresh)->not->toBeNull()
        ->and($fresh?->creator->name)->toBe('Rina Wijaya')
        ->and($fresh?->updater->name)->toBe('Sari Lestari')
        ->and($fresh?->finalized_at?->equalTo($finalizedAt))->toBeTrue();
});

test('referenced property cannot be deleted while monthly reports exist', function () {
    $property = Property::factory()->create();
    MonthlyReport::factory()->create(['property_id' => $property->id]);

    expect(fn () => $property->delete())->toThrow(QueryException::class);
});
