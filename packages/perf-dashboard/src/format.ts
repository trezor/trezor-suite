export const formatValue = (value: number | null | undefined): string => {
    if (value === null || value === undefined) return '—';
    if (Math.abs(value) >= 100) return Math.round(value).toLocaleString();

    return String(Math.round(value * 10) / 10);
};
