import { Translation } from '@suite/intl';
import { createAssetNativeTokenOption } from '@suite-common/trading';
import { mock } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { buildGlobalReceiveSections } from './buildGlobalReceiveSections';

const btc = { asset: createAssetNativeTokenOption('btc'), balance: undefined };
const eth = { asset: createAssetNativeTokenOption('eth'), balance: undefined };

describe('buildGlobalReceiveSections', () => {
    const myLabel = <Translation id="TR_MY_ASSETS" />;
    const otherLabel = <Translation id="TR_GLOBAL_RECEIVE_ALL_ASSETS" />;

    it.each([
        { myAssets: [], labels: [undefined] },
        { myAssets: [btc], labels: [myLabel, otherLabel] },
    ])('labels populated sections only when the user has assets ($#)', ({ myAssets, labels }) => {
        const sections = buildGlobalReceiveSections({
            myAssets,
            otherAssets: [eth],
            isNetworkDisabled: () => false,
        });

        const populated = sections.filter(section => section.rows.length > 0);
        expect(populated.map(section => section.label)).toEqual(labels);
    });

    it('disables the rows of a disabled network', () => {
        const sections = buildGlobalReceiveSections({
            myAssets: [],
            otherAssets: [eth, btc, eth],
            isNetworkDisabled: networkSymbol => networkSymbol === btc.asset.networkSymbol,
        });

        expect(sections[1]?.rows.map(row => row.isDisabled)).toEqual([false, true, false]);
    });

    it('checks each network only once across both sections', () => {
        const isNetworkDisabled = mock<(networkSymbol: NetworkSymbol) => boolean>(() => false);
        buildGlobalReceiveSections({
            myAssets: [btc, eth],
            otherAssets: [eth, btc, eth],
            isNetworkDisabled,
        });

        expect(isNetworkDisabled).toHaveBeenCalledTimes(2);
    });
});
