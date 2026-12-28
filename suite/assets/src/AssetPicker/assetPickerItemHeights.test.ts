import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    GROUP_CARD_PADDING,
    GROUP_HEADER_HEIGHT,
    getAssetPickerItemHeight,
} from './assetPickerItemHeights';
import { ASSET_ITEM_HEIGHT } from '../AssetItem/assetItemConstants';

describe('getAssetPickerItemHeight', () => {
    it('counts both headers, shared padding and only the rows in the expanded group', () => {
        const btc = { networkSymbol: asNetworkSymbol('btc'), value: 'BTC' };
        const eth = { networkSymbol: asNetworkSymbol('eth'), value: 'ETH' };
        const groups = [
            { key: 'first', label: 'First', rows: [btc] },
            { key: 'second', label: 'Second', rows: [btc, eth] },
        ];

        const height = getAssetPickerItemHeight({ type: 'groups', groups }, new Set(['second']));

        expect(height).toBe(
            2 * GROUP_CARD_PADDING + 2 * GROUP_HEADER_HEIGHT + 2 * ASSET_ITEM_HEIGHT,
        );
    });
});
