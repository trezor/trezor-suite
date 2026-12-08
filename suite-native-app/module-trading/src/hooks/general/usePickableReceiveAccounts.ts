import { useSelector } from 'react-redux';

import { selectDeviceStaticSessionId } from '@suite-common/device';
import { selectPickableAccounts } from '@suite-native/accounts';
import {
    type CombinedSelectorsRootState,
    selectVisibleDeviceAccountsByNetworkSymbolSorted,
} from '@suite-native/trading-state';
import { type NetworkSymbol } from '@trezor/network-module-types';

/** The network's accounts to receive into; hidden ones only when all of them are hidden. */
export const usePickableReceiveAccounts = (symbol: NetworkSymbol | null) =>
    useSelector((state: CombinedSelectorsRootState) =>
        selectPickableAccounts(
            state,
            selectVisibleDeviceAccountsByNetworkSymbolSorted(state, symbol),
            selectDeviceStaticSessionId(state),
        ),
    );
