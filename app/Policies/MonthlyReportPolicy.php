<?php

namespace App\Policies;

use App\Models\MonthlyReport;
use App\Models\User;

class MonthlyReportPolicy
{
    /**
     * Determine whether the staff member can view any monthly reports.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the staff member can view the monthly report.
     */
    public function view(User $user, MonthlyReport $monthlyReport): bool
    {
        return true;
    }

    /**
     * Determine whether the staff member can create monthly reports.
     */
    public function create(User $user): bool
    {
        return $user->isPropertyAdmin();
    }

    /**
     * Determine whether the staff member can update the monthly report.
     */
    public function update(User $user, MonthlyReport $monthlyReport): bool
    {
        return $user->isPropertyAdmin() && $monthlyReport->isDraft();
    }

    /**
     * Determine whether the staff member can delete the monthly report.
     */
    public function delete(User $user, MonthlyReport $monthlyReport): bool
    {
        return $user->isPropertyAdmin() && $monthlyReport->isDraft();
    }

    /**
     * Determine whether the staff member can finalize the monthly report.
     */
    public function finalize(User $user, MonthlyReport $monthlyReport): bool
    {
        return $user->isPropertyAdmin() && $monthlyReport->isDraft();
    }

    /**
     * Determine whether the staff member can reopen the finalized monthly report to draft.
     */
    public function reopen(User $user, MonthlyReport $monthlyReport): bool
    {
        return $user->isPropertyAdmin() && $monthlyReport->isFinal();
    }
}
