export const MONTH_OPTIONS = [
    { value: 1, label: 'Januari' },
    { value: 2, label: 'Februari' },
    { value: 3, label: 'Maret' },
    { value: 4, label: 'April' },
    { value: 5, label: 'Mei' },
    { value: 6, label: 'Juni' },
    { value: 7, label: 'Juli' },
    { value: 8, label: 'Agustus' },
    { value: 9, label: 'September' },
    { value: 10, label: 'Oktober' },
    { value: 11, label: 'November' },
    { value: 12, label: 'Desember' },
] as const;

export const SHORT_MONTH_NAMES = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
] as const;

const idrNumberFormatter = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
});

export function formatIdr(amount: number): string {
    return `Rp ${idrNumberFormatter.format(Math.trunc(amount))}`;
}

export function formatOccupancy(occupied: number, total: number): string {
    if (total <= 0) {
        return '—';
    }

    return `${percentFormatter.format((occupied / total) * 100)}%`;
}

export function calculateOccupancyPercent(
    occupied: number,
    total: number,
): number {
    if (total <= 0) {
        return 0;
    }

    const ratio = (occupied / total) * 100;

    return Math.min(100, Math.max(0, ratio));
}

export function formatPeriod(
    month: number,
    year: number,
    short = false,
): string {
    const index = month - 1;

    if (index < 0 || index > 11) {
        return String(year);
    }

    const name = short ? SHORT_MONTH_NAMES[index] : MONTH_OPTIONS[index].label;

    return `${name} ${year}`;
}

export function formatWibDateTime(iso: string | null): string | null {
    if (!iso) {
        return null;
    }

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    const formatted = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    }).format(date);

    return `${formatted.replace('.', ':')} WIB`;
}

export function formatThousandsInput(raw: string): string {
    if (raw === '') {
        return '';
    }

    if (!/^\d+$/.test(raw)) {
        return raw;
    }

    return idrNumberFormatter.format(Number(raw));
}

export function parseStrictNonNegativeInt(raw: string): number | null {
    const trimmed = raw.trim();

    if (trimmed === '' || !/^\d+$/.test(trimmed)) {
        return null;
    }

    const value = Number(trimmed);

    if (!Number.isSafeInteger(value) || value < 0) {
        return null;
    }

    return value;
}

export function sanitizeRupiahInput(input: string): string {
    const stripped = input.replace(/^Rp\s*/i, '').trim();

    // Preserve decimal/sign characters so client & server validation explicitly reject them
    if (/[.,-]/.test(stripped)) {
        return stripped;
    }

    return stripped.replace(/\s+/g, '');
}
