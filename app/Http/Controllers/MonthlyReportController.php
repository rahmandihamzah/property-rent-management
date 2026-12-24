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
use Illuminate\Support\Facades\DB;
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

        $propertyId = $this->parseIntQuery($request, 'property_id', 1, PHP_INT_MAX);
        $periodMonth = $this->parseIntQuery($request, 'period_month', 1, 12);
        $periodYear = $this->parseIntQuery($request, 'period_year', 2000, 2100);

        $rawStatus = $request->query('status');
        $status = is_string($rawStatus) ? ReportStatus::tryFrom($rawStatus) : null;

        $baseQuery = MonthlyReport::query()
            ->when($propertyId !== null, fn ($query) => $query->where('property_id', $propertyId))
            ->when($periodMonth !== null, fn ($query) => $query->where('period_month', $periodMonth))
            ->when($periodYear !== null, fn ($query) => $query->where('period_year', $periodYear));

        $draftCount = (clone $baseQuery)->draft()->count();
        $finalCount = (clone $baseQuery)->finalized()->count();

        $totalCount = MonthlyReport::query()->count();
        $totalDraftCount = MonthlyReport::query()->draft()->count();

        $reports = (clone $baseQuery)
            ->when($status !== null, fn ($query) => $query->where('status', $status->value))
            ->with([
                'property:id,name,total_units',
                'creator:id,name,role',
            ])
            ->latestPeriod()
            ->paginate(10)
            ->withQueryString()
            ->through(fn (MonthlyReport $report): array => $this->serializeReportItem($report, $user));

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

        return Inertia::render('reports/create', [
            'properties' => Property::query()
                ->orderBy('name')
                ->get(['id', 'name', 'total_units']),
            'existing_periods' => $this->existingPeriods(),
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

        MonthlyReport::query()->create([
            ...$this->extractAttributes($request->validated()),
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
                ...$this->serializeReportItem($monthlyReport, $user),
                'notes' => $monthlyReport->notes,
                'updater' => [
                    'id' => $monthlyReport->updater->id,
                    'name' => $monthlyReport->updater->name,
                    'role_label' => $monthlyReport->updater->role->label(),
                ],
                'created_at' => $monthlyReport->created_at?->toIso8601String(),
                'updated_at' => $monthlyReport->updated_at?->toIso8601String(),
                'finalized_at' => $monthlyReport->finalized_at?->toIso8601String(),
            ],
        ]);
    }

    /**
     * Show the form for editing the specified draft monthly report.
     */
    public function edit(MonthlyReport $monthlyReport): Response
    {
        Gate::authorize('update', $monthlyReport);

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
            'properties' => Property::query()
                ->orderBy('name')
                ->get(['id', 'name', 'total_units']),
            'existing_periods' => $this->existingPeriods($monthlyReport->id),
        ]);
    }

    /**
     * Update the specified draft monthly report in storage.
     */
    public function update(UpdateMonthlyReportRequest $request, MonthlyReport $monthlyReport): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $monthlyReport->update([
            ...$this->extractAttributes($request->validated()),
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

        $previousUrl = url()->previous();
        $previousPath = parse_url($previousUrl, PHP_URL_PATH);

        if ($previousPath === route('reports.index', [], false)) {
            return redirect()->to($previousUrl);
        }

        return to_route('reports.index');
    }

    /**
     * Finalize a draft monthly report and lock direct edits/deletes.
     */
    public function finalize(Request $request, MonthlyReport $monthlyReport): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        DB::transaction(function () use ($monthlyReport, $user): void {
            $lockedReport = MonthlyReport::query()->lockForUpdate()->findOrFail($monthlyReport->id);
            Gate::authorize('finalize', $lockedReport);
            $lockedReport->markAsFinal($user);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil difinalisasi dan dikunci.',
        ]);

        return back(fallback: route('reports.show', $monthlyReport));
    }

    /**
     * Reopen a finalized monthly report back to draft and clear finalized_at.
     */
    public function reopen(Request $request, MonthlyReport $monthlyReport): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        DB::transaction(function () use ($monthlyReport, $user): void {
            $lockedReport = MonthlyReport::query()->lockForUpdate()->findOrFail($monthlyReport->id);
            Gate::authorize('reopen', $lockedReport);
            $lockedReport->reopenAsDraft($user);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'Laporan Bulanan berhasil dibuka kembali ke status Draft.',
        ]);

        return back(fallback: route('reports.show', $monthlyReport));
    }

    /**
     * Serialize the common fields of a monthly report for Inertia responses.
     *
     * @return array<string, mixed>
     */
    private function serializeReportItem(MonthlyReport $report, User $user): array
    {
        return [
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
            'can_finalize' => $user->can('finalize', $report),
            'can_reopen' => $user->can('reopen', $report),
        ];
    }

    /**
     * Extract validated monthly report attributes with explicit integer casts.
     *
     * @param  array<string, mixed>  $validated
     * @return array{property_id: int, period_month: int, period_year: int, occupied_units: int, rent_received: int, arrears: int, notes: string|null}
     */
    private function extractAttributes(array $validated): array
    {
        return [
            'property_id' => (int) $validated['property_id'],
            'period_month' => (int) $validated['period_month'],
            'period_year' => (int) $validated['period_year'],
            'occupied_units' => (int) $validated['occupied_units'],
            'rent_received' => (int) $validated['rent_received'],
            'arrears' => (int) $validated['arrears'],
            'notes' => isset($validated['notes']) ? (string) $validated['notes'] : null,
        ];
    }

    /**
     * Get existing (property_id, period_month, period_year) tuples for client-side duplicate checks.
     *
     * @return array<int, array{property_id: int, period_month: int, period_year: int}>
     */
    private function existingPeriods(?int $excludeReportId = null): array
    {
        return MonthlyReport::query()
            ->when($excludeReportId !== null, fn ($query) => $query->whereKeyNot($excludeReportId))
            ->get(['property_id', 'period_month', 'period_year'])
            ->map(fn (MonthlyReport $report): array => [
                'property_id' => $report->property_id,
                'period_month' => $report->period_month,
                'period_year' => $report->period_year,
            ])
            ->values()
            ->all();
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
