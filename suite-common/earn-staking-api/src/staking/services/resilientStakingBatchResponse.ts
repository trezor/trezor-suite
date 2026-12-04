import { String, Unknown, array, object, ok, record, transform } from '@evolu/common';
import { captureException, withScope } from '@sentry/core';

import { stakingBatchResponse } from '../../api/schemas';
import { earnStakingWorkerBaseUrl } from '../../context';

// Derived from the generated schema rather than restated, so a regenerated shape flows through.
const stakingBatchDataItem = stakingBatchResponse.props.data.element;
const stakingBatchErrorsItem = stakingBatchResponse.props.errors.element;

type StakingBatchResponse = typeof stakingBatchResponse.Output;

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

export const resilientStakingBatchResponse = transform(
    'ResilientStakingBatch',
    object({ data: array(Unknown), errors: array(Unknown) }, record(String, Unknown)),
    stakingBatchResponse,
    {
        from: ({ data, errors }) => {
            const parsedData: StakingBatchResponse['data'][number][] = [];
            const droppedLabels: string[] = [];

            data.forEach((item, index) => {
                const result = stakingBatchDataItem.fromUnknown(item);

                if (result.ok) {
                    parsedData.push(result.value);
                } else {
                    droppedLabels.push(getDroppedItemLabel(item, index));
                }
            });

            if (droppedLabels.length) {
                void reportStakingBatchSchemaDrift(droppedLabels);
            }

            // An error code the generated enum does not know yet must not fail the whole batch either.
            const parsedErrors = errors.map((value): StakingBatchResponse['errors'][number] => {
                const result = stakingBatchErrorsItem.fromUnknown(value);

                return result.ok
                    ? result.value
                    : {
                          code: 'upstream_unknown_error',
                          message: `Unrecognized error entry: ${JSON.stringify(value)}`,
                      };
            });

            const validationErrors = droppedLabels.map(
                (label): StakingBatchResponse['errors'][number] => ({
                    code: 'upstream_validation_error',
                    message: `Suite schema mismatch, dropped ${label}`,
                }),
            );

            return ok({ data: parsedData, errors: [...parsedErrors, ...validationErrors] });
        },
        to: batch => batch,
    },
);
