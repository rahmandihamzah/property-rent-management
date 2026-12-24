export type ReportStatus = 'draft' | 'final';

export type PropertySummary = {
    id: number;
    name: string;
    total_units: number;
};

export type ReportStaffSummary = {
    id: number;
    name: string;
    role_label: string;
};

export type ExistingPeriod = {
    property_id: number;
    period_month: number;
    period_year: number;
};

export type MonthlyReportListItem = {
    id: number;
    property: PropertySummary;
    period_month: number;
    period_year: number;
    occupied_units: number;
    rent_received: number;
    arrears: number;
    status: ReportStatus;
    status_label: string;
    creator: ReportStaffSummary;
    can_edit: boolean;
    can_delete: boolean;
    can_finalize: boolean;
    can_reopen: boolean;
};

export type MonthlyReportDetail = {
    id: number;
    property: PropertySummary;
    period_month: number;
    period_year: number;
    occupied_units: number;
    rent_received: number;
    arrears: number;
    notes: string | null;
    status: ReportStatus;
    status_label: string;
    creator: ReportStaffSummary;
    updater: ReportStaffSummary;
    created_at: string | null;
    updated_at: string | null;
    finalized_at: string | null;
    can_edit: boolean;
    can_delete: boolean;
    can_finalize: boolean;
    can_reopen: boolean;
};

export type MonthlyReportFormValues = {
    id: number;
    property_id: number;
    period_month: number;
    period_year: number;
    occupied_units: number;
    rent_received: number;
    arrears: number;
    notes: string;
    status: ReportStatus;
    status_label: string;
};

export type MonthlyReportFilters = {
    property_id: string | null;
    period_month: string | null;
    period_year: string | null;
    status: ReportStatus | null;
};

export type MonthlyReportSummary = {
    total_count: number;
    total_draft_count: number;
    draft_count: number;
    final_count: number;
};

export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type PaginatedResponse<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: PaginationLink[];
};
