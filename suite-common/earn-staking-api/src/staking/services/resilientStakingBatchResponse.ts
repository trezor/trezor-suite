import { String, Unknown, array, object, record } from '@evolu/common';
import { captureException, withScope } from '@sentry/core';

import { StakingBatch } from '../../api';
import { earnStakingWorkerBaseUrl } from '../../context';
import type { StakingBatchDataItem, StakingBatchErrorsItem } from '../types';

const UnparsedStakingBatch = object(
    { data: array(Unknown), errors: array(Unknown) },
    record(String, Unknown),
);

// The generated Types do not expose their fields, so an entry is checked by parsing a batch that
// holds only that entry.
const parseDataItem = (item: unknown) => {
    const result = StakingBatch.fromUnknown({ data: [item], errors: [] });

    return result.ok ? result.value.data[0] : undefined;
};

const parseErrorsItem = (item: unknown) => {
    const result = StakingBatch.fromUnknown({ data: [], errors: [item] });

    return result.ok ? result.value.errors[0] : undefined;
};

const getDroppedItemLabel = (item: unknown, index: number) => {
    const result = object({ symbol: String }, record(String, Unknown)).fromUnknown(item);

    return result.ok ? result.value.symbol : `data[${index}]`;
};

const reportedDriftSignatures = new Set<string>();

const reportStakingBatchSchemaDrift = async (labels: string[]) => {
    const signature = labels.join(', ');

    if (reportedDriftSignatures.has(signature)) return;

    reportedDriftSignatures.add(signature);

    const baseUrl = await earnStakingWorkerBaseUrl.get();

    withScope(scope => {
        scope.setTag('error.code', 'staking_batch_schema_drift');
        scope.setTag('error.source', baseUrl);
        scope.setTag('error.service', 'staking_batch');
        captureException(
            new Error(`Staking batch entries no longer match the generated schemas: ${signature}`),
        );
    });
};

const salvageEntries = ({ data, errors }: typeof UnparsedStakingBatch.Output) => {
    const parsedData: StakingBatchDataItem[] = [];
    const droppedLabels: string[] = [];

    data.forEach((item, index) => {
        const parsedItem = parseDataItem(item);

        if (parsedItem) {
            parsedData.push(parsedItem);
        } else {
            droppedLabels.push(getDroppedItemLabel(item, index));
        }
    });

    if (droppedLabels.length) {
        void reportStakingBatchSchemaDrift(droppedLabels);
    }

    // An error code the generated enum does not know yet must not fail the whole batch either.
    const parsedErrors = errors.map(
        (value): StakingBatchErrorsItem =>
            parseErrorsItem(value) ?? {
                code: 'upstream_unknown_error',
                message: `Unrecognized error entry: ${JSON.stringify(value)}`,
            },
    );

    const validationErrors = droppedLabels.map(
        (label): StakingBatchErrorsItem => ({
            code: 'upstream_validation_error',
            message: `Suite schema mismatch, dropped ${label}`,
        }),
    );

    return { data: parsedData, errors: [...parsedErrors, ...validationErrors] };
};

// A value without the batch shape is passed on unchanged, so the generated Type reports why.
const salvageStakingBatch = (value: unknown) => {
    const batch = UnparsedStakingBatch.fromUnknown(value);

    return batch.ok ? salvageEntries(batch.value) : value;
};

export const resilientStakingBatchResponse: typeof StakingBatch = {
    fromUnknown: value => StakingBatch.fromUnknown(salvageStakingBatch(value)),
    '~standard': {
        ...StakingBatch['~standard'],
        validate: value => StakingBatch['~standard'].validate(salvageStakingBatch(value)),
    },
};
