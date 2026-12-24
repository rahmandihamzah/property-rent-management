<?php

namespace App\Http\Controllers;

use App\Enums\ReportStatus;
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

        if ($queryMonth !== null && $queryYear !== null) {
            $selectedMonth = $queryMonth;
            $selectedYear = $queryYear;
            $isFallbackPeriod = false;
        } else {
            [$selectedMonth, $selectedYear, $isFallbackPeriod] = $this->resolveDefaultPeriod($currentMonth, $currentYear);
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

        $properties = Property::query()
            ->orderBy('id')
            ->get(['id', 'name', 'total_units']);
        $propertiesById = $properties->keyBy('id');

        $periodReportsByProperty = MonthlyReport::query()
            ->forPeriod($selectedMonth, $selectedYear)
            ->get(['property_id', 'status', 'occupied_units', 'rent_received', 'arrears'])
            ->keyBy('property_id');

        $totalProperties = $properties->count();

        $finalReports = $periodReportsByProperty->filter(
            fn (MonthlyReport $report): bool => $report->isFinal()
        );

        $finalPropertiesCount = $finalReports->count();
        $hasFinalReports = $finalPropertiesCount > 0;

        $totalRentReceived = $hasFinalReports ? (int) $finalReports->sum('rent_received') : null;
        $totalArrears = $hasFinalReports ? (int) $finalReports->sum('arrears') : null;
        $finalOccupiedUnits = $hasFinalReports ? (int) $finalReports->sum('occupied_units') : 0;
        $finalTotalUnits = $hasFinalReports
            ? (int) $finalReports->sum(fn (MonthlyReport $report): int => (int) ($propertiesById->get($report->property_id)?->total_units ?? 0))
            : 0;
        $occupancyRate = $hasFinalReports
            ? $this->calculateOccupancyRate($finalOccupiedUnits, $finalTotalUnits)
            : null;

        $totalDraftCount = MonthlyReport::query()->draft()->count();
        $selectedPeriodDraftCount = $periodReportsByProperty->filter(
            fn (MonthlyReport $report): bool => $report->isDraft()
        )->count();
        $otherPeriodsDraftCount = $totalDraftCount - $selectedPeriodDraftCount;

        $propertySummaries = $properties
            ->map(function (Property $property) use ($periodReportsByProperty): array {
                /** @var MonthlyReport|null $report */
                $report = $periodReportsByProperty->get($property->id);

                if ($report !== null && $report->isFinal()) {
                    return [
                        'property_id' => $property->id,
                        'property_name' => $property->name,
                        'total_units' => $property->total_units,
                        'report_state' => ReportStatus::Final->value,
                        'status_label' => ReportStatus::Final->label(),
                        'occupied_units' => $report->occupied_units,
                        'occupancy_rate' => $this->calculateOccupancyRate($report->occupied_units, $property->total_units),
                        'rent_received' => $report->rent_received,
                        'arrears' => $report->arrears,
                    ];
                }

                $isDraft = $report !== null && $report->isDraft();

                return [
                    'property_id' => $property->id,
                    'property_name' => $property->name,
                    'total_units' => $property->total_units,
                    'report_state' => $isDraft ? ReportStatus::Draft->value : 'missing',
                    'status_label' => $isDraft ? 'Masih Draft' : 'Belum Dilaporkan',
                    'occupied_units' => null,
                    'occupancy_rate' => null,
                    'rent_received' => null,
                    'arrears' => null,
                ];
            })
            ->values()
            ->all();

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
            'property_summaries' => $propertySummaries,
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
     * Calculate rounded occupancy percentage from occupied and total units.
     */
    private function calculateOccupancyRate(int $occupiedUnits, int $totalUnits): ?float
    {
        return $totalUnits > 0
            ? round(($occupiedUnits / $totalUnits) * 100, 1)
            : null;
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
