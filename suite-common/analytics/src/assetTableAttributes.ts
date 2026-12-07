import { type AttributeDef } from './eventDefinition';
import { type NavigateFlowFrom } from './events/navigateFlowEvent';

export type AssetTableFrom = Extract<NavigateFlowFrom, 'dashboard' | 'account-overview'>;

export type AssetTableAttributes = {
    from: AttributeDef<AssetTableFrom>;
    networkSymbol?: AttributeDef<string>;
};

export const assetTableAttributes = {
    from: {
        changelog: [{ version: '26.12.0', notes: 'added' }],
        description:
            'Where the asset table is: `dashboard` for Home, `account-overview` for the desktop account overview',
    },
    networkSymbol: {
        changelog: [{ version: '26.12.0', notes: 'added' }],
        description:
            'The network symbol of the account (e.g., `btc`, `eth`), reported from the account overview only',
    },
} satisfies Required<AssetTableAttributes>;
