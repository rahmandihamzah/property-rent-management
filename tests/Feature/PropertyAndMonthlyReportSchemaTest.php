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

    expect($properties)->toHaveCount(3);
    expect($properties->pluck('total_units', 'name')->all())->toBe([
        'Apartemen BSD' => 16,
        'Griya Bintaro' => 20,
        'Kos Margonda' => 36,
    ]);
    expect($properties->sum('total_units'))->toBe(72);
});

test('database seeder seeds both staff and the 3 properties', function () {
    $this->seed(DatabaseSeeder::class);

    $this->assertDatabaseCount('users', 2);
    $this->assertDatabaseCount('properties', 3);
});

test('property name must be unique', function () {
    Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 20]);

    expect(fn () => Property::factory()->create(['name' => 'Griya Bintaro', 'total_units' => 25]))
        ->toThrow(UniqueConstraintViolationException::class);
});

test('unsaved monthly report defaults to draft status', function () {
    $report = new MonthlyReport;

    expect($report->status)->toBe(ReportStatus::Draft);
});

test('monthly report factory defaults to draft with integer casts and valid relationships', function () {
    $report = MonthlyReport::factory()->create([
        'rent_received' => 32_500_000,
        'arrears' => 2_000_000,
    ]);

    expect($report->status)->toBe(ReportStatus::Draft);
    expect($report->status->label())->toBe('Draft');
    expect($report->isDraft())->toBeTrue();
    expect($report->isFinal())->toBeFalse();
    expect($report->finalized_at)->toBeNull();
    expect($report->period_month)->toBeInt();
    expect($report->period_year)->toBeInt();
    expect($report->occupied_units)->toBeInt();
    expect($report->rent_received)->toBe(32_500_000);
    expect($report->arrears)->toBe(2_000_000);
    expect($report->property)->toBeInstanceOf(Property::class);
    expect($report->property->total_units)->toBeInt();
    expect($report->occupied_units)->toBeGreaterThanOrEqual(0)->toBeLessThanOrEqual($report->property->total_units);
    expect($report->creator)->toBeInstanceOf(User::class);
    expect($report->updater)->toBeInstanceOf(User::class);
    expect($report->updater->is($report->creator))->toBeTrue();
    expect($report->property->monthlyReports()->pluck('id')->all())->toBe([$report->id]);
});

test('monthly report factory respects small property unit capacity', function () {
    $smallProperty = Property::factory()->create(['total_units' => 5]);

    $report = MonthlyReport::factory()->for($smallProperty)->create();

    expect($report->occupied_units)->toBeGreaterThanOrEqual(0)->toBeLessThanOrEqual(5);
});

test('monthly report finalized state sets final status and finalized_at timestamp', function () {
    $finalizedAt = CarbonImmutable::create(2026, 12, 22, 10, 5, 0);

    $report = MonthlyReport::factory()->finalized($finalizedAt)->create();

    expect($report->status)->toBe(ReportStatus::Final);
    expect($report->status->label())->toBe('Final');
    expect($report->isFinal())->toBeTrue();
    expect($report->isDraft())->toBeFalse();
    expect($report->finalized_at)->toBeInstanceOf(CarbonImmutable::class);
    expect($report->finalized_at?->equalTo($finalizedAt))->toBeTrue();
});

test('monthly report allows same property across different periods and different properties in same period', function () {
    $property = Property::factory()->create();
    $otherProperty = Property::factory()->create();

    MonthlyReport::factory()->for($property)->forPeriod(12, 2026)->create();
    MonthlyReport::factory()->for($property)->forPeriod(11, 2026)->create();
    MonthlyReport::factory()->for($property)->forPeriod(12, 2025)->create();
    MonthlyReport::factory()->for($otherProperty)->forPeriod(12, 2026)->create();

    $this->assertDatabaseCount('monthly_reports', 4);
});

test('monthly report rejects duplicate property, month, and year combination', function () {
    $property = Property::factory()->create();
    MonthlyReport::factory()->for($property)->forPeriod(12, 2026)->create();

    expect(fn () => MonthlyReport::factory()->for($property)->forPeriod(12, 2026)->create())
        ->toThrow(UniqueConstraintViolationException::class);
});

test('monthly report scopes filter by status, period, and latest period ordering', function () {
    $propertyA = Property::factory()->create();
    $propertyB = Property::factory()->create();

    $oldFinal = MonthlyReport::factory()->for($propertyA)->finalized()->forPeriod(10, 2025)->create();
    $novDraft = MonthlyReport::factory()->for($propertyA)->draft()->forPeriod(11, 2026)->create();
    $decDraft = MonthlyReport::factory()->for($propertyA)->draft()->forPeriod(12, 2026)->create();
    $decFinal = MonthlyReport::factory()->for($propertyB)->finalized()->forPeriod(12, 2026)->create();

    expect(MonthlyReport::query()->draft()->pluck('id')->all())
        ->toEqualCanonicalizing([$novDraft->id, $decDraft->id]);
    expect(MonthlyReport::query()->finalized()->pluck('id')->all())
        ->toEqualCanonicalizing([$oldFinal->id, $decFinal->id]);
    expect(MonthlyReport::query()->forPeriod(12, 2026)->pluck('id')->all())
        ->toEqualCanonicalizing([$decDraft->id, $decFinal->id]);
    expect(MonthlyReport::query()->latestPeriod()->pluck('id')->all())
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

    expect($fresh)->not->toBeNull();
    expect($fresh?->creator->name)->toBe('Rina Wijaya');
    expect($fresh?->updater->name)->toBe('Sari Lestari');
    expect($fresh?->finalized_at?->equalTo($finalizedAt))->toBeTrue();
});

test('referenced property cannot be deleted while monthly reports exist', function () {
    $property = Property::factory()->create();
    MonthlyReport::factory()->for($property)->create();

    expect(fn () => $property->delete())->toThrow(QueryException::class);
});

test('referenced staff member cannot be deleted while monthly reports exist', function () {
    $creator = User::factory()->propertyAdmin()->create();
    $updater = User::factory()->propertyAdmin()->create();

    MonthlyReport::factory()->create([
        'created_by' => $creator->id,
        'updated_by' => $updater->id,
    ]);

    expect(fn () => $creator->delete())->toThrow(QueryException::class);
    expect(fn () => $updater->delete())->toThrow(QueryException::class);
});
