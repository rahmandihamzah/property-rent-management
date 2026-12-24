<?php

namespace App\Http\Controllers;

use App\Enums\ReportStatus;
use App\Http\Requests\StoreMonthlyReportRequest;
use App\Http\Requests\UpdateMonthlyReportRequest;
use App\Models\MonthlyReport;
use App\Models\Property;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class MonthlyReportController extends Controller
{
    /**
     * Display a listing of monthly reports with filters and latest-period sorting.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', MonthlyReport::class);

        /** @var User $user */
        $user = $request->user();

        $rawPropertyId = $request->query('property_id');
        $propertyId = is_numeric($rawPropertyId) && (int) $rawPropertyId > 0 ? (int) $rawPropertyId : null;

        $rawPeriodMonth = $request->query('period_month');
        $periodMonth = is_numeric($rawPeriodMonth) && (int) $rawPeriodMonth >= 1 && (int) $rawPeriodMonth <= 12
            ? (int) $rawPeriodMonth
            : null;

        $rawPeriodYear = $request->query('period_year');
        $periodYear = is_numeric($rawPeriodYear) && (int) $rawPeriodYear >= 2000 && (int) $rawPeriodYear <= 2100
            ? (int) $rawPeriodYear
            : null;

        $rawStatus = $request->query('status');
        $status = is_string($rawStatus) ? ReportStatus::tryFrom($rawStatus) : null;

        $baseQuery = MonthlyReport::query()
            ->when($propertyId !== null, fn ($query) => $query->where('property_id', $propertyId))
            ->when($periodMonth !== null, fn ($query) => $query->where('period_month', $periodMonth))
            ->when($periodYear !== null, fn ($query) => $query->where('period_year', $periodYear));

        $filteredTotalCount = (clone $baseQuery)->count();
        $draftCount = (clone $baseQuery)->draft()->count();
        $finalCount = (clone $baseQuery)->finalized()->count();

        $totalCount = MonthlyReport::query()->count();
        $totalDraftCount = MonthlyReport::query()->draft()->count();

        $reports = (clone $baseQuery)
            ->when($status !== null, fn ($query) => $query->where('status', $status->value))
            ->with([
                'property:id,name,total_units',
                'creator:id,name,role',
                'updater:id,name,role',
            ])
            ->latestPeriod()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (MonthlyReport $report): array => [
                'id' => $report->id,
                'property' => [
                    'id' => $report->property->id,
                    'name' => $report->property->name,
                    'total_units' => $report->property->total_units,
                ],
                'period_month' => $report->period_month,
                'period_year' => $report->period_year,
                'occupied_units' => $report->occupied_units,
                'rent_received' => $report->rent_received,
                'arrears' => $report->arrears,
                'status' => $report->status->value,
                'status_label' => $report->status->label(),
                'creator' => [
                    'id' => $report->creator->id,
                    'name' => $report->creator->name,
                    'role_label' => $report->creator->role->label(),
                ],
                'can_edit' => $user->can('update', $report),
                'can_delete' => $user->can('delete', $report),
            ]);

        $properties = Property::query()
            ->orderBy('name')
            ->get(['id', 'name', 'total_units']);

        $availableYears = MonthlyReport::query()
            ->distinct()
            ->pluck('period_year')
            ->push((int) now()->format('Y'))
            ->map(fn ($year): int => (int) $year)
            ->unique()
            ->sortDesc()
            ->values()
            ->all();

        return Inertia::render('reports/index', [
            'reports' => $reports,
            'properties' => $properties,
            'available_years' => $availableYears,
            'filters' => [
                'property_id' => $propertyId !== null ? (string) $propertyId : null,
                'period_month' => $periodMonth !== null ? (string) $periodMonth : null,
                'period_year' => $periodYear !== null ? (string) $periodYear : null,
                'status' => $status?->value,
            ],
            'summary' => [
                'total_count' => $totalCount,
                'total_draft_count' => $totalDraftCount,
                'filtered_total_count' => $filteredTotalCount,
                'draft_count' => $draftCount,
                'final_count' => $finalCount,
            ],
        ]);
    }

    /**
     * Show the form for creating a new draft monthly report.
     */
    public function create(): Response
    {
        Gate::authorize('create', MonthlyReport::class);

        $properties = Property::query()
            ->orderBy('name')
            ->get(['id', 'name', 'total_units']);

        $existingPeriods = MonthlyReport::query()
            ->get(['property_id', 'period_month', 'period_year'])
            ->map(fn (MonthlyReport $report): array => [
                'property_id' => $report->property_id,
                'period_month' => $report->period_month,
                'period_year' => $report->period_year,
            ])
            ->values()
            ->all();

        return Inertia::render('reports/create', [
            'properties' => $properties,
            'existing_periods' => $existingPeriods,
            'default_month' => (int) now()->format('n'),
            'default_year' => (int) now()->format('Y'),
        ]);
    }

    /**
     * Store a newly created draft monthly report in storage.
     */
    public function store(StoreMonthlyReportRequest $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validated();

        MonthlyReport::query()->create([
            'property_id' => (int) $validated['property_id'],
            'period_month' => (int) $validated['period_month'],
            'period_year' => (int) $validated['period_year'],
            'occupied_units' => (int) $validated['occupied_units'],
            'rent_received' => (int) $validated['rent_received'],
            'arrears' => (int) $validated['arrears'],
            'notes' => $validated['notes'] ?? null,
            'status' => ReportStatus::Draft,
            'created_by' => $user->id,
            'updated_by' => $user->id,
            'finalized_at' => null,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil disimpan sebagai Draft.',
        ]);

        return to_route('reports.index');
    }

    /**
     * Display the specified monthly report with audit metadata.
     */
    public function show(Request $request, MonthlyReport $monthlyReport): Response
    {
        Gate::authorize('view', $monthlyReport);

        /** @var User $user */
        $user = $request->user();

        $monthlyReport->load([
            'property:id,name,total_units',
            'creator:id,name,role',
            'updater:id,name,role',
        ]);

        return Inertia::render('reports/show', [
            'report' => [
                'id' => $monthlyReport->id,
                'property' => [
                    'id' => $monthlyReport->property->id,
                    'name' => $monthlyReport->property->name,
                    'total_units' => $monthlyReport->property->total_units,
                ],
                'period_month' => $monthlyReport->period_month,
                'period_year' => $monthlyReport->period_year,
                'occupied_units' => $monthlyReport->occupied_units,
                'rent_received' => $monthlyReport->rent_received,
                'arrears' => $monthlyReport->arrears,
                'notes' => $monthlyReport->notes,
                'status' => $monthlyReport->status->value,
                'status_label' => $monthlyReport->status->label(),
                'creator' => [
                    'id' => $monthlyReport->creator->id,
                    'name' => $monthlyReport->creator->name,
                    'role_label' => $monthlyReport->creator->role->label(),
                ],
                'updater' => [
                    'id' => $monthlyReport->updater->id,
                    'name' => $monthlyReport->updater->name,
                    'role_label' => $monthlyReport->updater->role->label(),
                ],
                'created_at' => $monthlyReport->created_at?->toIso8601String(),
                'updated_at' => $monthlyReport->updated_at?->toIso8601String(),
                'finalized_at' => $monthlyReport->finalized_at?->toIso8601String(),
                'can_edit' => $user->can('update', $monthlyReport),
                'can_delete' => $user->can('delete', $monthlyReport),
            ],
        ]);
    }

    /**
     * Show the form for editing the specified draft monthly report.
     */
    public function edit(MonthlyReport $monthlyReport): Response
    {
        Gate::authorize('update', $monthlyReport);

        $monthlyReport->load('property:id,name,total_units');

        $properties = Property::query()
            ->orderBy('name')
            ->get(['id', 'name', 'total_units']);

        $existingPeriods = MonthlyReport::query()
            ->whereKeyNot($monthlyReport->id)
            ->get(['property_id', 'period_month', 'period_year'])
            ->map(fn (MonthlyReport $report): array => [
                'property_id' => $report->property_id,
                'period_month' => $report->period_month,
                'period_year' => $report->period_year,
            ])
            ->values()
            ->all();

        return Inertia::render('reports/edit', [
            'report' => [
                'id' => $monthlyReport->id,
                'property_id' => $monthlyReport->property_id,
                'period_month' => $monthlyReport->period_month,
                'period_year' => $monthlyReport->period_year,
                'occupied_units' => $monthlyReport->occupied_units,
                'rent_received' => $monthlyReport->rent_received,
                'arrears' => $monthlyReport->arrears,
                'notes' => $monthlyReport->notes ?? '',
                'status' => $monthlyReport->status->value,
                'status_label' => $monthlyReport->status->label(),
            ],
            'properties' => $properties,
            'existing_periods' => $existingPeriods,
        ]);
    }

    /**
     * Update the specified draft monthly report in storage.
     */
    public function update(UpdateMonthlyReportRequest $request, MonthlyReport $monthlyReport): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validated();

        $monthlyReport->update([
            'property_id' => (int) $validated['property_id'],
            'period_month' => (int) $validated['period_month'],
            'period_year' => (int) $validated['period_year'],
            'occupied_units' => (int) $validated['occupied_units'],
            'rent_received' => (int) $validated['rent_received'],
            'arrears' => (int) $validated['arrears'],
            'notes' => $validated['notes'] ?? null,
            'updated_by' => $user->id,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil diperbarui.',
        ]);

        return to_route('reports.show', $monthlyReport);
    }

    /**
     * Remove the specified draft monthly report from storage.
     */
    public function destroy(MonthlyReport $monthlyReport): RedirectResponse
    {
        Gate::authorize('delete', $monthlyReport);

        $monthlyReport->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil dihapus.',
        ]);

        return to_route('reports.index');
    }
}
