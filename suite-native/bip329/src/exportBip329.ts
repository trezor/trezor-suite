import { suiteSyncToBip329 } from '@suite-common/bip329';
import { type AllLabelsForAccount } from '@suite-common/suite-sync';
import { type ExportTextFileResult, exportTextFile } from '@suite-native/helpers';
import { sanitizeFilename } from '@trezor/utils';

const createJsonlContent = (labels: AllLabelsForAccount): string => {
    const labelsToExport = suiteSyncToBip329({
        outputLabels: labels.outputLabels,
        addressLabels: labels.addressLabels,
        allSpendable: true,
    });

    return labelsToExport.map(obj => JSON.stringify(obj)).join('\n');
};

const buildFileName = (accountLabel: string | null): string => {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const safeLabel = sanitizeFilename(accountLabel ?? 'account_labels') ?? 'account_labels';

    return `${safeLabel}-${timestamp}.jsonl`;
};

export const exportBip329 = (
    accountLabel: string | null,
    labels: AllLabelsForAccount,
): Promise<ExportTextFileResult> =>
    exportTextFile({
        fileName: buildFileName(accountLabel),
        content: createJsonlContent(labels),
        mimeType: 'application/jsonl',
        uti: 'public.jsonl',
    });
