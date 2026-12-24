export type DashboardPeriod = {
    month: number;
    year: number;
    is_fallback_period: boolean;
};

export type DashboardMetrics = {
    total_properties: number;
    final_properties_count: number;
    total_rent_received: number | null;
    total_arrears: number | null;
    occupancy_rate: number | null;
    final_occupied_units: number;
    final_total_units: number;
};

export type DashboardDraftSummary = {
    total_count: number;
    selected_period_count: number;
    other_periods_count: number;
};

export type PropertyReportState = 'final' | 'draft' | 'missing';

export type DashboardPropertySummary = {
    property_id: number;
    property_name: string;
    total_units: number;
    report_id: number | null;
    report_state: PropertyReportState;
    status_label: string;
    occupied_units: number | null;
    occupancy_rate: number | null;
    rent_received: number | null;
    arrears: number | null;
};
