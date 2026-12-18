import { type AssetTableAttributes, assetTableAttributes } from '../assetTableAttributes';
import { EventType } from '../constants';
import type { AttributeDef, EventDef } from '../eventDefinition';

type Attributes = AssetTableAttributes & {
    action: AttributeDef<
        'show-more' | 'show-less' | 'expand-zero-balance' | 'collapse-zero-balance'
    >;
};

export const dashboardAssetTableEvent: EventDef<Attributes, EventType.DashboardAssetTable> = {
    name: EventType.DashboardAssetTable,
    descriptionTrigger:
        'User clicks Show more or Show less under the asset table, on Home or on the desktop account overview, or opens or closes the Zero-balance tokens group of the account overview',
    changelog: [
        { version: '26.11.0', notes: 'added' },
        { version: '26.12.0', notes: 'also reported from the desktop account overview' },
    ],

    attributes: {
        action: {
            changelog: [
                { version: '26.11.0', notes: 'added' },
                {
                    version: '26.12.0',
                    notes: 'added `expand-zero-balance` and `collapse-zero-balance`',
                },
            ],
            description:
                '`show-more` when the table unfolds, `show-less` when it folds back, `expand-zero-balance` when the Zero-balance tokens group of the account overview opens, `collapse-zero-balance` when it closes',
        },
        ...assetTableAttributes,
    },
};
