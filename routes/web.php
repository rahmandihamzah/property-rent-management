<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\MonthlyReportController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', fn (Request $request) => $request->user()
    ? to_route('dashboard')
    : to_route('login')
)->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::resource('reports', MonthlyReportController::class)
        ->parameters(['reports' => 'monthlyReport']);
    Route::post('reports/{monthlyReport}/finalize', [MonthlyReportController::class, 'finalize'])
        ->name('reports.finalize');
    Route::post('reports/{monthlyReport}/reopen', [MonthlyReportController::class, 'reopen'])
        ->name('reports.reopen');
});

require __DIR__.'/settings.php';
