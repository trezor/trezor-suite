import { type AssetTableAttributes, assetTableAttributes } from '../assetTableAttributes';
import { EventType } from '../constants';
import type { AttributeDef, EventDef } from '../eventDefinition';

type Attributes = AssetTableAttributes & {
    type: AttributeDef<'grouping' | 'show-small-balances'>;
    value: AttributeDef<'default' | 'by-networks' | boolean>;
};

export const dashboardAssetListMenuEvent: EventDef<Attributes, EventType.DashboardAssetListMenu> = {
    name: EventType.DashboardAssetListMenu,
    descriptionTrigger:
        'User changes an option in the asset table filter menu, on Home or on the desktop account overview',
    changelog: [
        { version: '26.11.0', notes: 'added' },
        { version: '26.12.0', notes: 'also reported from the desktop account overview' },
    ],

    attributes: {
        type: {
            changelog: [{ version: '26.11.0', notes: 'added' }],
            description:
                'The changed option: `grouping` for the row grouping, `show-small-balances` for the small balances switch. The account overview has no grouping',
        },
        value: {
            changelog: [{ version: '26.11.0', notes: 'added' }],
            description:
                'The new value: `default` or `by-networks` for `grouping`, `true` or `false` for `show-small-balances`. Small balances is one setting shared by Home and every account',
        },
        ...assetTableAttributes,
    },
};
