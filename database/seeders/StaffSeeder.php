<?php

namespace Database\Seeders;

use App\Enums\StaffRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class StaffSeeder extends Seeder
{
    /**
     * Seed the initial Teduh Properti internal staff accounts.
     */
    public function run(): void
    {
        $staffMembers = [
            [
                'name' => 'Rina Wijaya',
                'email' => 'rina@teduhproperti.id',
                'role' => StaffRole::PropertyAdmin->value,
                'password' => 'password',
                'email_verified_at' => now(),
            ],
            [
                'name' => 'Budi Santoso',
                'email' => 'budi@teduhproperti.id',
                'role' => StaffRole::OperationsManager->value,
                'password' => 'password',
                'email_verified_at' => now(),
            ],
        ];

        foreach ($staffMembers as $staff) {
            User::query()->updateOrCreate(
                ['email' => $staff['email']],
                $staff,
            );
        }
    }
}
