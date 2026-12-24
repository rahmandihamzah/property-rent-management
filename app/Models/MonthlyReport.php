<?php

namespace App\Models;

use App\Enums\ReportStatus;
use Carbon\CarbonImmutable;
use Database\Factories\MonthlyReportFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $property_id
 * @property int $period_month
 * @property int $period_year
 * @property int $occupied_units
 * @property int $rent_received
 * @property int $arrears
 * @property string|null $notes
 * @property ReportStatus $status
 * @property int $created_by
 * @property int $updated_by
 * @property CarbonImmutable|null $finalized_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $updated_at
 */
#[Fillable([
    'property_id',
    'period_month',
    'period_year',
    'occupied_units',
    'rent_received',
    'arrears',
    'notes',
    'status',
    'created_by',
    'updated_by',
    'finalized_at',
])]
class MonthlyReport extends Model
{
    /** @use HasFactory<MonthlyReportFactory> */
    use HasFactory;

    /**
     * The model's default values for attributes.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => ReportStatus::Draft->value,
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'period_month' => 'integer',
            'period_year' => 'integer',
            'occupied_units' => 'integer',
            'rent_received' => 'integer',
            'arrears' => 'integer',
            'status' => ReportStatus::class,
            'finalized_at' => 'datetime',
        ];
    }

    /**
     * Get the property associated with the monthly report.
     *
     * @return BelongsTo<Property, $this>
     */
    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    /**
     * Get the staff member who created the monthly report.
     *
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the staff member who last updated the monthly report.
     *
     * @return BelongsTo<User, $this>
     */
    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function isDraft(): bool
    {
        return $this->status === ReportStatus::Draft;
    }

    public function isFinal(): bool
    {
        return $this->status === ReportStatus::Final;
    }

    /**
     * Mark this report as Final, locking direct edits/deletes and stamping finalized_at.
     */
    public function markAsFinal(User $actor): void
    {
        $this->update([
            'status' => ReportStatus::Final,
            'finalized_at' => now(),
            'updated_by' => $actor->id,
        ]);
    }

    /**
     * Reopen this report as Draft, unlocking edits/deletes and clearing finalized_at.
     */
    public function reopenAsDraft(User $actor): void
    {
        $this->update([
            'status' => ReportStatus::Draft,
            'finalized_at' => null,
            'updated_by' => $actor->id,
        ]);
    }

    /**
     * Scope a query to only include draft reports.
     *
     * @param  Builder<MonthlyReport>  $query
     */
    #[Scope]
    protected function draft(Builder $query): void
    {
        $query->where('status', ReportStatus::Draft->value);
    }

    /**
     * Scope a query to only include final reports.
     *
     * @param  Builder<MonthlyReport>  $query
     */
    #[Scope]
    protected function finalized(Builder $query): void
    {
        $query->where('status', ReportStatus::Final->value);
    }

    /**
     * Scope a query to reports for a specific reporting period.
     *
     * @param  Builder<MonthlyReport>  $query
     */
    #[Scope]
    protected function forPeriod(Builder $query, int $month, int $year): void
    {
        $query->where('period_month', $month)
            ->where('period_year', $year);
    }

    /**
     * Scope a query to order reports by latest reporting period first.
     *
     * @param  Builder<MonthlyReport>  $query
     */
    #[Scope]
    protected function latestPeriod(Builder $query): void
    {
        $query->orderByDesc('period_year')
            ->orderByDesc('period_month')
            ->orderByDesc('id');
    }
}
