<?php

namespace App\Http\Controllers;

use App\Models\MonthlyReport;
use App\Models\Property;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Handle the incoming request and render the monthly summary dashboard.
     */
    public function __invoke(Request $request): Response
    {
        $queryMonth = $this->parseIntQuery($request, 'period_month', 1, 12);
        $queryYear = $this->parseIntQuery($request, 'period_year', 2000, 2100);

        $currentMonth = (int) now()->format('n');
        $currentYear = (int) now()->format('Y');

        [$defaultMonth, $defaultYear, $isFallbackPeriod] = $this->resolveDefaultPeriod($currentMonth, $currentYear);

        $selectedMonth = $queryMonth ?? $defaultMonth;
        $selectedYear = $queryYear ?? $defaultYear;

        if ($queryMonth !== null || $queryYear !== null) {
            $isFallbackPeriod = false;
        }

        $availableYears = MonthlyReport::query()
            ->distinct()
            ->pluck('period_year')
            ->push($currentYear, $selectedYear)
            ->map(fn ($year): int => (int) $year)
            ->unique()
            ->sortDesc()
            ->values()
            ->all();

        $totalProperties = Property::query()->count();

        $finalReports = MonthlyReport::query()
            ->forPeriod($selectedMonth, $selectedYear)
            ->finalized()
            ->with('property:id,total_units')
            ->get();

        $finalPropertiesCount = $finalReports->count();
        $hasFinalReports = $finalPropertiesCount > 0;

        $totalRentReceived = $hasFinalReports ? (int) $finalReports->sum('rent_received') : null;
        $totalArrears = $hasFinalReports ? (int) $finalReports->sum('arrears') : null;
        $finalOccupiedUnits = $hasFinalReports ? (int) $finalReports->sum('occupied_units') : 0;
        $finalTotalUnits = $hasFinalReports
            ? (int) $finalReports->sum(fn (MonthlyReport $report): int => $report->property->total_units)
            : 0;
        $occupancyRate = ($hasFinalReports && $finalTotalUnits > 0)
            ? round(($finalOccupiedUnits / $finalTotalUnits) * 100, 1)
            : null;

        $totalDraftCount = MonthlyReport::query()->draft()->count();
        $selectedPeriodDraftCount = MonthlyReport::query()
            ->forPeriod($selectedMonth, $selectedYear)
            ->draft()
            ->count();
        $otherPeriodsDraftCount = $totalDraftCount - $selectedPeriodDraftCount;

        return Inertia::render('dashboard', [
            'period' => [
                'month' => $selectedMonth,
                'year' => $selectedYear,
                'is_fallback_period' => $isFallbackPeriod,
            ],
            'available_years' => $availableYears,
            'metrics' => [
                'total_properties' => $totalProperties,
                'final_properties_count' => $finalPropertiesCount,
                'total_rent_received' => $totalRentReceived,
                'total_arrears' => $totalArrears,
                'occupancy_rate' => $occupancyRate,
                'final_occupied_units' => $finalOccupiedUnits,
                'final_total_units' => $finalTotalUnits,
            ],
            'drafts' => [
                'total_count' => $totalDraftCount,
                'selected_period_count' => $selectedPeriodDraftCount,
                'other_periods_count' => $otherPeriodsDraftCount,
            ],
        ]);
    }

    /**
     * Resolve default period: current month if it has any report, else latest reported period, else current month.
     *
     * @return array{0: int, 1: int, 2: bool}
     */
    private function resolveDefaultPeriod(int $currentMonth, int $currentYear): array
    {
        if (MonthlyReport::query()->forPeriod($currentMonth, $currentYear)->exists()) {
            return [$currentMonth, $currentYear, false];
        }

        $latestReport = MonthlyReport::query()
            ->latestPeriod()
            ->first(['period_month', 'period_year']);

        if ($latestReport !== null) {
            return [$latestReport->period_month, $latestReport->period_year, true];
        }

        return [$currentMonth, $currentYear, false];
    }

    /**
     * Parse an optional integer query parameter within inclusive bounds.
     */
    private function parseIntQuery(Request $request, string $key, int $min, int $max): ?int
    {
        $raw = $request->query($key);

        if (! is_string($raw) || preg_match('/^\d+$/', $raw) !== 1) {
            return null;
        }

        $value = (int) $raw;

        return $value >= $min && $value <= $max ? $value : null;
    }
}
