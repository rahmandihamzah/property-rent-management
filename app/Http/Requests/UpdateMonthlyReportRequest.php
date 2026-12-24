<?php

namespace App\Http\Requests;

use App\Concerns\MonthlyReportValidationRules;
use App\Models\MonthlyReport;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMonthlyReportRequest extends FormRequest
{
    use MonthlyReportValidationRules;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $monthlyReport = $this->route('monthlyReport');

        return $monthlyReport instanceof MonthlyReport
            && ($this->user()?->can('update', $monthlyReport) ?? false);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, ValidationRule|Rule|string>>
     */
    public function rules(): array
    {
        /** @var MonthlyReport|null $monthlyReport */
        $monthlyReport = $this->route('monthlyReport');

        return $this->monthlyReportRules($monthlyReport);
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return $this->monthlyReportMessages();
    }

    /**
     * Get custom attributes for validator errors.
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return $this->monthlyReportAttributes();
    }
}
