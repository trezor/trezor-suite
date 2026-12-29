import { type ExportTextFileResult, exportTextFile } from '@suite-native/helpers';

const buildFileName = (): string => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    return `trade-history-${timestamp}.csv`;
};

export const exportTradingHistoryCsv = (csvContent: string): Promise<ExportTextFileResult> =>
    exportTextFile({
        fileName: buildFileName(),
        content: csvContent,
        mimeType: 'text/csv',
        uti: 'public.comma-separated-values-text',
    });
