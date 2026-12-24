<?php

namespace Database\Factories;

use App\Enums\ReportStatus;
use App\Models\MonthlyReport;
use App\Models\Property;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MonthlyReport>
 */
class MonthlyReportFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'property_id' => Property::factory(),
            'period_month' => fake()->numberBetween(1, 12),
            'period_year' => (int) now()->format('Y'),
            'occupied_units' => function (array $attributes): int {
                $property = $attributes['property_id'] ?? null;
                $totalUnits = $property instanceof Property
                    ? $property->total_units
                    : (is_int($property) ? Property::query()->find($property)?->total_units : null);

                return fake()->numberBetween(0, is_int($totalUnits) ? $totalUnits : 16);
            },
            'rent_received' => fake()->numberBetween(10, 50) * 1_000_000,
            'arrears' => fake()->numberBetween(0, 5) * 500_000,
            'notes' => fake()->optional()->sentence(),
            'status' => ReportStatus::Draft->value,
            'created_by' => User::factory()->propertyAdmin(),
            'updated_by' => fn (array $attributes): mixed => $attributes['created_by'],
            'finalized_at' => null,
        ];
    }

    /**
     * Indicate that the monthly report is a draft.
     */
    public function draft(): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => ReportStatus::Draft->value,
            'finalized_at' => null,
        ]);
    }

    /**
     * Indicate that the monthly report is finalized.
     */
    public function finalized(?CarbonInterface $finalizedAt = null): static
    {
        return $this->state(fn (array $attributes): array => [
            'status' => ReportStatus::Final->value,
            'finalized_at' => $finalizedAt ?? now(),
        ]);
    }

    /**
     * Set the reporting period (month and year).
     */
    public function forPeriod(int $month, int $year): static
    {
        return $this->state(fn (array $attributes): array => [
            'period_month' => $month,
            'period_year' => $year,
        ]);
    }

    /**
     * Set the creating and updating staff member.
     */
    public function byStaff(User $staff): static
    {
        return $this->state(fn (array $attributes): array => [
            'created_by' => $staff->id,
            'updated_by' => $staff->id,
        ]);
    }
}
