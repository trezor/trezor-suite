import { type AssetTableAttributes, assetTableAttributes } from '../assetTableAttributes';
import { EventType } from '../constants';
import type { AttributeDef, EventDef } from '../eventDefinition';

type Attributes = AssetTableAttributes & {
    action: AttributeDef<'expand' | 'collapse' | 'hide-collection' | 'show-collection'>;
    collectionCount?: AttributeDef<number>;
    hiddenCount?: AttributeDef<number>;
};

export const dashboardNftsEvent: EventDef<Attributes, EventType.DashboardNfts> = {
    name: EventType.DashboardNfts,
    descriptionTrigger:
        'User expands or collapses the NFTs section under the asset table, or hides or shows an NFT collection in it, on Home or on the desktop account overview',
    changelog: [
        { version: '26.11.0', notes: 'added' },
        { version: '26.12.0', notes: 'also reported from the desktop account overview' },
        { version: '26.12.0', notes: 'reports hiding and showing an NFT collection' },
    ],

    attributes: {
        action: {
            changelog: [
                { version: '26.11.0', notes: 'added' },
                { version: '26.12.0', notes: 'added `hide-collection` and `show-collection`' },
            ],
            description:
                '`expand` when the section opens, `collapse` when it closes, `hide-collection` when a shown NFT collection is hidden, `show-collection` when a hidden one is shown again',
        },
        collectionCount: {
            changelog: [{ version: '26.11.0', notes: 'added' }],
            description: 'Number of shown NFT collections, reported on `expand`',
        },
        hiddenCount: {
            changelog: [{ version: '26.11.0', notes: 'added' }],
            description: 'Number of hidden NFT collections, reported on `expand`',
        },
        ...assetTableAttributes,
        networkSymbol: {
            changelog: [{ version: '26.12.0', notes: 'added' }],
            description:
                'The network symbol (e.g., `eth`, `base`): of the account for `expand` and `collapse`, reported from the account overview only; of the collection for `hide-collection` and `show-collection`, reported from Home as well',
        },
    },
};
