<?php

namespace Database\Seeders;

use App\Models\Property;
use Illuminate\Database\Seeder;

class PropertySeeder extends Seeder
{
    /**
     * Seed the fixed Teduh Properti master data for Fase Awal.
     */
    public function run(): void
    {
        $properties = [
            [
                'name' => 'Griya Bintaro',
                'total_units' => 20,
            ],
            [
                'name' => 'Kos Margonda',
                'total_units' => 36,
            ],
            [
                'name' => 'Apartemen BSD',
                'total_units' => 16,
            ],
        ];

        foreach ($properties as $property) {
            Property::query()->updateOrCreate(
                ['name' => $property['name']],
                $property,
            );
        }
    }
}
