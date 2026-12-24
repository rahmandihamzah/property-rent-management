import { Link, useForm } from '@inertiajs/react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import {
    store,
    update,
} from '@/actions/App/Http/Controllers/MonthlyReportController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    calculateOccupancyPercent,
    formatIdr,
    formatOccupancy,
    formatPeriod,
    MONTH_OPTIONS,
    parseStrictNonNegativeInt,
} from '@/lib/formatters';
import { cn } from '@/lib/utils';
import { index as reportsIndex, show as reportsShow } from '@/routes/reports';
import type {
    ExistingPeriod,
    MonthlyReportFormValues,
    PropertySummary,
} from '@/types';

type ReportFormProps = {
    mode: 'create' | 'edit';
    properties: PropertySummary[];
    existingPeriods: ExistingPeriod[];
    defaultMonth?: number;
    defaultYear?: number;
    report?: MonthlyReportFormValues;
};

type FormFieldKey =
    | 'property_id'
    | 'period_month'
    | 'period_year'
    | 'occupied_units'
    | 'rent_received'
    | 'arrears'
    | 'notes';

type FormFieldsState = Record<FormFieldKey, string>;

export function ReportForm({
    mode,
    properties,
    existingPeriods,
    defaultMonth,
    defaultYear,
    report,
}: ReportFormProps) {
    const fallbackYear = defaultYear ?? new Date().getFullYear();
    const fallbackMonth = defaultMonth ?? new Date().getMonth() + 1;

    const { data, setData, post, put, processing, errors, clearErrors } =
        useForm<FormFieldsState>({
            property_id: report
                ? String(report.property_id)
                : String(properties[0]?.id ?? ''),
            period_month: report
                ? String(report.period_month)
                : String(fallbackMonth),
            period_year: report
                ? String(report.period_year)
                : String(fallbackYear),
            occupied_units: report ? String(report.occupied_units) : '',
            rent_received: report ? String(report.rent_received) : '',
            arrears: report ? String(report.arrears) : '',
            notes: report?.notes ?? '',
        });

    const [clientErrors, setClientErrors] = useState<
        Partial<Record<FormFieldKey, string>>
    >({});

    const selectedProperty = useMemo(
        () =>
            properties.find(
                (property) => String(property.id) === data.property_id,
            ) ?? null,
        [properties, data.property_id],
    );

    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const set = new Set<number>([
            currentYear - 2,
            currentYear - 1,
            currentYear,
            currentYear + 1,
            fallbackYear,
        ]);

        if (report?.period_year) {
            set.add(report.period_year);
        }

        const parsedDataYear = parseStrictNonNegativeInt(data.period_year);

        if (
            parsedDataYear &&
            parsedDataYear >= 2000 &&
            parsedDataYear <= 2100
        ) {
            set.add(parsedDataYear);
        }

        return Array.from(set).sort((a, b) => b - a);
    }, [fallbackYear, report?.period_year, data.period_year]);

    const parsedMonth = parseStrictNonNegativeInt(data.period_month);
    const parsedYear = parseStrictNonNegativeInt(data.period_year);
    const parsedOccupied = parseStrictNonNegativeInt(data.occupied_units);
    const parsedRent = parseStrictNonNegativeInt(data.rent_received);
    const parsedArrears = parseStrictNonNegativeInt(data.arrears);

    const isPeriodDuplicate = useMemo(() => {
        if (!selectedProperty || !parsedMonth || !parsedYear) {
            return false;
        }

        return existingPeriods.some(
            (item) =>
                item.property_id === selectedProperty.id &&
                item.period_month === parsedMonth &&
                item.period_year === parsedYear,
        );
    }, [existingPeriods, selectedProperty, parsedMonth, parsedYear]);

    const isOccupiedValid =
        selectedProperty !== null &&
        parsedOccupied !== null &&
        parsedOccupied >= 0 &&
        parsedOccupied <= selectedProperty.total_units;

    const isMonetaryValid =
        parsedRent !== null &&
        parsedRent >= 0 &&
        parsedArrears !== null &&
        parsedArrears >= 0;

    const occupancyDisplay =
        selectedProperty && parsedOccupied !== null && parsedOccupied >= 0
            ? formatOccupancy(parsedOccupied, selectedProperty.total_units)
            : '—';

    const occupancyBarPercent =
        selectedProperty && parsedOccupied !== null
            ? calculateOccupancyPercent(
                  parsedOccupied,
                  selectedProperty.total_units,
              )
            : 0;

    const totalBill =
        parsedRent !== null || parsedArrears !== null
            ? (parsedRent ?? 0) + (parsedArrears ?? 0)
            : null;

    const displayPeriod =
        parsedMonth !== null && parsedYear !== null
            ? formatPeriod(parsedMonth, parsedYear)
            : '—';

    const mergedError = (field: FormFieldKey): string | undefined =>
        clientErrors[field] ?? errors[field];

    const handleFieldChange = (field: FormFieldKey, value: string) => {
        setData(field, value);

        const fieldsToClear: FormFieldKey[] = [field];

        if (
            field === 'property_id' ||
            field === 'period_month' ||
            field === 'period_year'
        ) {
            if (!fieldsToClear.includes('period_month')) {
                fieldsToClear.push('period_month');
            }
        }

        if (field === 'property_id') {
            fieldsToClear.push('occupied_units');
        }

        setClientErrors((prev) => {
            const next = { ...prev };
            let changed = false;

            for (const key of fieldsToClear) {
                if (key in next) {
                    delete next[key];
                    changed = true;
                }
            }

            return changed ? next : prev;
        });

        for (const key of fieldsToClear) {
            if (errors[key]) {
                clearErrors(key);
            }
        }
    };

    const validateClientSide = (): boolean => {
        const nextErrors: Partial<Record<FormFieldKey, string>> = {};

        if (!selectedProperty) {
            nextErrors.property_id = 'Properti wajib dipilih.';
        }

        if (parsedMonth === null || parsedMonth < 1 || parsedMonth > 12) {
            nextErrors.period_month =
                'Bulan Periode Laporan harus antara 1 sampai 12.';
        } else if (isPeriodDuplicate) {
            nextErrors.period_month =
                'Laporan Bulanan untuk Properti dan Periode Laporan tersebut sudah ada.';
        }

        if (parsedYear === null || parsedYear < 2000 || parsedYear > 2100) {
            nextErrors.period_year =
                'Tahun Periode Laporan harus antara 2000 sampai 2100.';
        }

        if (data.occupied_units.trim() === '') {
            nextErrors.occupied_units = 'Unit Terisi wajib diisi.';
        } else if (parsedOccupied === null) {
            nextErrors.occupied_units =
                'Unit Terisi harus berupa bilangan bulat tanpa desimal.';
        } else if (
            selectedProperty &&
            parsedOccupied > selectedProperty.total_units
        ) {
            nextErrors.occupied_units = `Unit Terisi tidak boleh melebihi Total Unit Properti (${selectedProperty.total_units} Unit).`;
        }

        if (data.rent_received.trim() === '') {
            nextErrors.rent_received = 'Sewa Diterima wajib diisi.';
        } else if (parsedRent === null) {
            nextErrors.rent_received =
                'Sewa Diterima harus berupa nominal bulat tanpa desimal (minimal Rp 0).';
        }

        if (data.arrears.trim() === '') {
            nextErrors.arrears = 'Tunggakan wajib diisi.';
        } else if (parsedArrears === null) {
            nextErrors.arrears =
                'Tunggakan harus berupa nominal bulat tanpa desimal (minimal Rp 0).';
        }

        if (data.notes.length > 2000) {
            nextErrors.notes = 'Catatan tidak boleh lebih dari 2000 karakter.';
        }

        setClientErrors(nextErrors);

        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!validateClientSide()) {
            return;
        }

        if (mode === 'edit' && report) {
            put(update.url(report.id), {
                preserveScroll: true,
            });

            return;
        }

        post(store.url(), {
            preserveScroll: true,
        });
    };

    const cancelHref =
        mode === 'edit' && report ? reportsShow(report.id) : reportsIndex();

    const maxUnitsLabel = selectedProperty
        ? `${selectedProperty.total_units} Unit`
        : '—';

    return (
        <form
            onSubmit={handleSubmit}
            noValidate
            className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]"
        >
            {/* Left Form Card */}
            <section className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="border-b border-border px-6 py-4">
                    <h2 className="text-[15px] leading-[18px] font-semibold text-foreground">
                        Data Agregat Laporan Bulanan
                    </h2>
                </div>

                <div className="flex flex-col gap-5 p-6">
                    {/* Row 1: Property, Month, Year */}
                    <div className="grid gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_120px]">
                        <div className="flex flex-col gap-1.5">
                            <Label
                                htmlFor="property_id"
                                className="text-xs font-medium text-muted-foreground"
                            >
                                Properti{' '}
                                <span className="text-[var(--danger-fg)]">
                                    *
                                </span>
                            </Label>
                            <Select
                                value={data.property_id}
                                onValueChange={(value) =>
                                    handleFieldChange('property_id', value)
                                }
                            >
                                <SelectTrigger
                                    id="property_id"
                                    aria-invalid={Boolean(
                                        mergedError('property_id'),
                                    )}
                                    className="h-[38px] w-full rounded-lg border-border bg-[var(--surface-2)] text-[13px] text-foreground"
                                >
                                    <SelectValue placeholder="Pilih Properti" />
                                </SelectTrigger>
                                <SelectContent>
                                    {properties.map((property) => (
                                        <SelectItem
                                            key={property.id}
                                            value={String(property.id)}
                                        >
                                            {property.name} —{' '}
                                            {property.total_units} Unit
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={mergedError('property_id')} />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label
                                htmlFor="period_month"
                                className="text-xs font-medium text-muted-foreground"
                            >
                                Bulan Laporan{' '}
                                <span className="text-[var(--danger-fg)]">
                                    *
                                </span>
                            </Label>
                            <Select
                                value={data.period_month}
                                onValueChange={(value) =>
                                    handleFieldChange('period_month', value)
                                }
                            >
                                <SelectTrigger
                                    id="period_month"
                                    aria-invalid={Boolean(
                                        mergedError('period_month'),
                                    )}
                                    className="h-[38px] w-full rounded-lg border-border bg-[var(--surface-2)] text-[13px] text-foreground"
                                >
                                    <SelectValue placeholder="Pilih Bulan" />
                                </SelectTrigger>
                                <SelectContent>
                                    {MONTH_OPTIONS.map((month) => (
                                        <SelectItem
                                            key={month.value}
                                            value={String(month.value)}
                                        >
                                            {month.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={mergedError('period_month')} />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label
                                htmlFor="period_year"
                                className="text-xs font-medium text-muted-foreground"
                            >
                                Tahun{' '}
                                <span className="text-[var(--danger-fg)]">
                                    *
                                </span>
                            </Label>
                            <Select
                                value={data.period_year}
                                onValueChange={(value) =>
                                    handleFieldChange('period_year', value)
                                }
                            >
                                <SelectTrigger
                                    id="period_year"
                                    aria-invalid={Boolean(
                                        mergedError('period_year'),
                                    )}
                                    className="h-[38px] w-full rounded-lg border-border bg-[var(--surface-2)] text-[13px] text-foreground"
                                >
                                    <SelectValue placeholder="Tahun" />
                                </SelectTrigger>
                                <SelectContent>
                                    {yearOptions.map((year) => (
                                        <SelectItem
                                            key={year}
                                            value={String(year)}
                                        >
                                            {year}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={mergedError('period_year')} />
                        </div>
                    </div>

                    {/* Info Banner */}
                    <div
                        className={cn(
                            'flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs leading-[18px]',
                            isPeriodDuplicate
                                ? 'border-[var(--danger-border)] bg-[var(--danger-tint)] text-[var(--danger-fg)]'
                                : 'border-[var(--info)]/25 bg-[var(--info-tint)] text-[var(--info-fg)]',
                        )}
                    >
                        <Info
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>
                            {isPeriodDuplicate
                                ? `Laporan Bulanan untuk ${selectedProperty?.name} pada ${displayPeriod} sudah terdaftar. Pilih Properti atau Periode Laporan lain.`
                                : 'Setiap Properti hanya dapat memiliki 1 Laporan Bulanan untuk kombinasi (Properti, Bulan, Tahun).'}
                        </span>
                    </div>

                    {/* Row 2: Occupied Units, Rent Received, Arrears */}
                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <Label
                                htmlFor="occupied_units"
                                className="text-xs font-medium text-muted-foreground"
                            >
                                Unit Terisi{' '}
                                <span className="text-[var(--danger-fg)]">
                                    *
                                </span>{' '}
                                (Maks. {maxUnitsLabel})
                            </Label>
                            <Input
                                id="occupied_units"
                                name="occupied_units"
                                type="text"
                                inputMode="numeric"
                                autoComplete="off"
                                value={data.occupied_units}
                                onChange={(e) =>
                                    handleFieldChange(
                                        'occupied_units',
                                        e.target.value,
                                    )
                                }
                                placeholder="Contoh: 18"
                                aria-invalid={Boolean(
                                    mergedError('occupied_units'),
                                )}
                                className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] px-3 text-[13px] text-foreground tabular-nums placeholder:text-[var(--subtle-foreground)]"
                            />
                            <p className="text-[11px] leading-[14px] text-[var(--subtle-foreground)]">
                                Bilangan bulat 0 ≤ Unit Terisi ≤{' '}
                                {selectedProperty?.total_units ?? 0}
                            </p>
                            <InputError
                                message={mergedError('occupied_units')}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label
                                htmlFor="rent_received"
                                className="text-xs font-medium text-muted-foreground"
                            >
                                Sewa Diterima (Rp){' '}
                                <span className="text-[var(--danger-fg)]">
                                    *
                                </span>
                            </Label>
                            <div className="relative">
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] font-medium text-[var(--subtle-foreground)]"
                                >
                                    Rp
                                </span>
                                <Input
                                    id="rent_received"
                                    name="rent_received"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    value={data.rent_received}
                                    onChange={(e) =>
                                        handleFieldChange(
                                            'rent_received',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="32500000"
                                    aria-invalid={Boolean(
                                        mergedError('rent_received'),
                                    )}
                                    className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] pr-3 pl-9 text-[13px] text-foreground tabular-nums placeholder:text-[var(--subtle-foreground)]"
                                />
                            </div>
                            <p className="text-[11px] leading-[14px] text-[var(--subtle-foreground)]">
                                {parsedRent !== null
                                    ? formatIdr(parsedRent)
                                    : 'Nominal bulat tanpa desimal, minimal 0'}
                            </p>
                            <InputError
                                message={mergedError('rent_received')}
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label
                                htmlFor="arrears"
                                className="text-xs font-medium text-muted-foreground"
                            >
                                Tunggakan Periode Ini (Rp){' '}
                                <span className="text-[var(--danger-fg)]">
                                    *
                                </span>
                            </Label>
                            <div className="relative">
                                <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] font-medium text-[var(--subtle-foreground)]"
                                >
                                    Rp
                                </span>
                                <Input
                                    id="arrears"
                                    name="arrears"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    value={data.arrears}
                                    onChange={(e) =>
                                        handleFieldChange(
                                            'arrears',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="0"
                                    aria-invalid={Boolean(
                                        mergedError('arrears'),
                                    )}
                                    className="h-[38px] rounded-lg border-border bg-[var(--surface-2)] pr-3 pl-9 text-[13px] text-foreground tabular-nums placeholder:text-[var(--subtle-foreground)]"
                                />
                            </div>
                            <p className="text-[11px] leading-[14px] text-[var(--subtle-foreground)]">
                                {parsedArrears !== null
                                    ? `${formatIdr(parsedArrears)} · bukan akumulasi lintas bulan`
                                    : 'Bukan akumulasi lintas bulan'}
                            </p>
                            <InputError message={mergedError('arrears')} />
                        </div>
                    </div>

                    {/* Row 3: Notes */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                            <Label
                                htmlFor="notes"
                                className="text-xs font-medium text-muted-foreground"
                            >
                                Catatan Tambahan (Opsional)
                            </Label>
                            <span className="text-[11px] text-[var(--subtle-foreground)] tabular-nums">
                                {data.notes.length} / 2000
                            </span>
                        </div>
                        <textarea
                            id="notes"
                            name="notes"
                            rows={4}
                            value={data.notes}
                            onChange={(e) =>
                                handleFieldChange('notes', e.target.value)
                            }
                            placeholder="Contoh: Konfirmasi penjaga per tanggal 28, alasan Tunggakan, atau kondisi Unit kosong."
                            aria-invalid={Boolean(mergedError('notes'))}
                            className="w-full resize-y rounded-lg border border-border bg-[var(--surface-2)] px-3 py-2.5 text-[13px] leading-[19px] text-foreground transition-[color,box-shadow] outline-none placeholder:text-[var(--subtle-foreground)] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"
                        />
                        <InputError message={mergedError('notes')} />
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-[var(--surface-2)]/40 px-6 py-4">
                    <span className="text-xs text-[var(--subtle-foreground)]">
                        Status saat disimpan:{' '}
                        <strong className="font-semibold text-[var(--warning-fg)]">
                            Draft
                        </strong>
                    </span>

                    <div className="flex items-center gap-2.5">
                        <Button
                            type="button"
                            variant="outline"
                            asChild
                            className="h-9 rounded-lg border-border bg-[var(--surface-2)] px-4 text-[13px] font-medium text-foreground hover:bg-[var(--surface-3)]"
                        >
                            <Link href={cancelHref}>Batal</Link>
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            data-test="submit-report-button"
                            className="h-9 rounded-lg bg-primary px-4 text-[13px] font-medium text-white hover:bg-primary/90"
                        >
                            {processing
                                ? 'Menyimpan...'
                                : mode === 'edit'
                                  ? 'Simpan Perubahan'
                                  : 'Simpan sebagai Draft'}
                        </Button>
                    </div>
                </div>
            </section>

            {/* Right Preview Card */}
            <aside className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5">
                <h2 className="text-[15px] leading-[18px] font-semibold text-foreground">
                    Pratinjau Perhitungan
                </h2>

                {/* Occupancy Preview Box */}
                <div className="flex flex-col gap-2 rounded-xl border border-border bg-[var(--surface-2)] p-4">
                    <span className="text-[11px] font-semibold text-[var(--subtle-foreground)]">
                        Estimasi Tingkat Hunian
                    </span>
                    <span className="text-[32px] leading-none font-bold tracking-tight text-[var(--accent-cyan-light)] tabular-nums">
                        {occupancyDisplay}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {parsedOccupied !== null ? parsedOccupied : '—'} Unit
                        Terisi ÷ {selectedProperty?.total_units ?? '—'} Total
                        Unit
                    </span>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-3)]">
                        <div
                            className="h-full rounded-full bg-[var(--accent-cyan)] transition-all duration-200"
                            style={{ width: `${occupancyBarPercent}%` }}
                        />
                    </div>
                </div>

                {/* Summary Key-Values */}
                <div className="flex flex-col divide-y divide-border text-[13px]">
                    <div className="flex items-center justify-between gap-3 py-2.5">
                        <span className="text-xs text-muted-foreground">
                            Properti
                        </span>
                        <span className="font-semibold text-foreground">
                            {selectedProperty?.name ?? '—'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                        <span className="text-xs text-muted-foreground">
                            Periode Laporan
                        </span>
                        <span className="font-semibold text-foreground">
                            {displayPeriod}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                        <span className="text-xs text-muted-foreground">
                            Total Tagihan
                        </span>
                        <span className="font-semibold text-secondary-foreground tabular-nums">
                            {totalBill !== null ? formatIdr(totalBill) : '—'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                        <span className="text-xs text-muted-foreground">
                            {mode === 'edit' ? 'Status' : 'Status Awal'}
                        </span>
                        <span className="font-semibold text-[var(--warning-fg)]">
                            Draft
                        </span>
                    </div>
                </div>

                {/* Live Validation Checklist */}
                <div className="flex flex-col gap-2.5 border-t border-border pt-4">
                    <span className="text-xs font-semibold text-secondary-foreground">
                        Validasi Input
                    </span>

                    <ul className="flex flex-col gap-2 text-xs">
                        <ValidationItem
                            valid={
                                Boolean(selectedProperty) &&
                                parsedMonth !== null &&
                                parsedMonth >= 1 &&
                                parsedMonth <= 12 &&
                                parsedYear !== null &&
                                parsedYear >= 2000 &&
                                parsedYear <= 2100 &&
                                !isPeriodDuplicate
                            }
                            label={
                                isPeriodDuplicate
                                    ? 'Kombinasi periode sudah digunakan'
                                    : 'Kombinasi periode belum digunakan'
                            }
                        />
                        <ValidationItem
                            valid={isOccupiedValid}
                            label={`Unit Terisi dalam rentang 0–${selectedProperty?.total_units ?? 0}`}
                        />
                        <ValidationItem
                            valid={isMonetaryValid}
                            label="Nominal bulat tanpa desimal"
                        />
                    </ul>
                </div>
            </aside>
        </form>
    );
}

function ValidationItem({ valid, label }: { valid: boolean; label: string }) {
    return (
        <li className="flex items-center gap-2 text-muted-foreground">
            {valid ? (
                <CheckCircle2
                    className="size-4 shrink-0 text-[var(--success-fg)]"
                    aria-hidden="true"
                />
            ) : (
                <XCircle
                    className="size-4 shrink-0 text-[var(--subtle-foreground)]"
                    aria-hidden="true"
                />
            )}
            <span className={cn(valid && 'text-secondary-foreground')}>
                {label}
            </span>
        </li>
    );
}
