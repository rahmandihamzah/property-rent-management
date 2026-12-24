<?php

namespace App\Concerns;

use App\Models\MonthlyReport;
use App\Models\Property;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

trait MonthlyReportValidationRules
{
    /**
     * Get the validation rules used to validate monthly reports.
     *
     * @return array<string, array<int, ValidationRule|Rule|string>>
     */
    protected function monthlyReportRules(?MonthlyReport $ignoreReport = null): array
    {
        $propertyId = $this->parseStrictIntegerInput('property_id');
        $periodYear = $this->parseStrictIntegerInput('period_year');

        $property = $propertyId !== null && $propertyId > 0
            ? Property::query()->find($propertyId)
            : null;

        $periodMonthRules = ['required', 'integer', 'between:1,12'];

        if ($property !== null && $periodYear !== null && $periodYear >= 2000 && $periodYear <= 2100) {
            $uniqueRule = Rule::unique('monthly_reports', 'period_month')
                ->where('property_id', $property->id)
                ->where('period_year', $periodYear);

            if ($ignoreReport !== null) {
                $uniqueRule->ignore($ignoreReport);
            }

            $periodMonthRules[] = $uniqueRule;
        }

        $occupiedUnitsRules = ['required', 'integer', 'min:0'];

        if ($property !== null) {
            $occupiedUnitsRules[] = "max:{$property->total_units}";
        }

        return [
            'property_id' => ['required', 'integer', 'exists:properties,id'],
            'period_month' => $periodMonthRules,
            'period_year' => ['required', 'integer', 'between:2000,2100'],
            'occupied_units' => $occupiedUnitsRules,
            'rent_received' => ['required', 'integer', 'min:0'],
            'arrears' => ['required', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * Get custom messages for monthly report validator errors.
     *
     * @return array<string, string>
     */
    protected function monthlyReportMessages(): array
    {
        return [
            'property_id.required' => 'Properti wajib dipilih.',
            'property_id.integer' => 'Properti yang dipilih tidak valid.',
            'property_id.exists' => 'Properti yang dipilih tidak ditemukan.',
            'period_month.required' => 'Bulan Periode Laporan wajib dipilih.',
            'period_month.integer' => 'Bulan Periode Laporan harus berupa bilangan bulat.',
            'period_month.between' => 'Bulan Periode Laporan harus antara 1 sampai 12.',
            'period_month.unique' => 'Laporan Bulanan untuk Properti dan Periode Laporan tersebut sudah ada.',
            'period_year.required' => 'Tahun Periode Laporan wajib diisi.',
            'period_year.integer' => 'Tahun Periode Laporan harus berupa bilangan bulat.',
            'period_year.between' => 'Tahun Periode Laporan harus antara 2000 sampai 2100.',
            'occupied_units.required' => 'Unit Terisi wajib diisi.',
            'occupied_units.integer' => 'Unit Terisi harus berupa bilangan bulat tanpa desimal.',
            'occupied_units.min' => 'Unit Terisi tidak boleh kurang dari 0.',
            'occupied_units.max' => 'Unit Terisi tidak boleh melebihi Total Unit Properti (:max Unit).',
            'rent_received.required' => 'Sewa Diterima wajib diisi.',
            'rent_received.integer' => 'Sewa Diterima harus berupa nominal bulat tanpa desimal.',
            'rent_received.min' => 'Sewa Diterima minimal Rp 0.',
            'arrears.required' => 'Tunggakan wajib diisi.',
            'arrears.integer' => 'Tunggakan harus berupa nominal bulat tanpa desimal.',
            'arrears.min' => 'Tunggakan minimal Rp 0.',
            'notes.string' => 'Catatan harus berupa teks.',
            'notes.max' => 'Catatan tidak boleh lebih dari :max karakter.',
        ];
    }

    /**
     * Get custom attributes for monthly report validator errors.
     *
     * @return array<string, string>
     */
    protected function monthlyReportAttributes(): array
    {
        return [
            'property_id' => 'Properti',
            'period_month' => 'Bulan Periode Laporan',
            'period_year' => 'Tahun Periode Laporan',
            'occupied_units' => 'Unit Terisi',
            'rent_received' => 'Sewa Diterima',
            'arrears' => 'Tunggakan',
            'notes' => 'Catatan',
        ];
    }

    /**
     * Parse a request input strictly as an integer without coercing floats or arrays.
     */
    protected function parseStrictIntegerInput(string $key): ?int
    {
        $value = $this->input($key);

        if (is_int($value)) {
            return $value;
        }

        if (is_string($value) && preg_match('/^\d+$/', trim($value)) === 1) {
            return (int) trim($value);
        }

        return null;
    }
}
