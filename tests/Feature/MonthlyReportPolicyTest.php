<?php

use App\Models\MonthlyReport;
use App\Models\User;
use App\Policies\MonthlyReportPolicy;

test('property admin has full permissions on draft reports and read-only on final reports', function () {
    $policy = new MonthlyReportPolicy;
    $admin = User::factory()->propertyAdmin()->create();
    $draft = MonthlyReport::factory()->draft()->create();
    $final = MonthlyReport::factory()->finalized()->create();

    expect($policy->viewAny($admin))->toBeTrue()
        ->and($policy->view($admin, $draft))->toBeTrue()
        ->and($policy->view($admin, $final))->toBeTrue()
        ->and($policy->create($admin))->toBeTrue()
        ->and($policy->update($admin, $draft))->toBeTrue()
        ->and($policy->delete($admin, $draft))->toBeTrue()
        ->and($policy->finalize($admin, $draft))->toBeTrue()
        ->and($policy->reopen($admin, $draft))->toBeFalse()
        ->and($policy->update($admin, $final))->toBeFalse()
        ->and($policy->delete($admin, $final))->toBeFalse()
        ->and($policy->finalize($admin, $final))->toBeFalse()
        ->and($policy->reopen($admin, $final))->toBeTrue();
});

test('operations manager has read-only permissions across draft and final reports', function () {
    $policy = new MonthlyReportPolicy;
    $manager = User::factory()->operationsManager()->create();
    $draft = MonthlyReport::factory()->draft()->create();
    $final = MonthlyReport::factory()->finalized()->create();

    expect($policy->viewAny($manager))->toBeTrue()
        ->and($policy->view($manager, $draft))->toBeTrue()
        ->and($policy->view($manager, $final))->toBeTrue()
        ->and($policy->create($manager))->toBeFalse()
        ->and($policy->update($manager, $draft))->toBeFalse()
        ->and($policy->delete($manager, $draft))->toBeFalse()
        ->and($policy->finalize($manager, $draft))->toBeFalse()
        ->and($policy->reopen($manager, $draft))->toBeFalse()
        ->and($policy->update($manager, $final))->toBeFalse()
        ->and($policy->delete($manager, $final))->toBeFalse()
        ->and($policy->finalize($manager, $final))->toBeFalse()
        ->and($policy->reopen($manager, $final))->toBeFalse();
});
