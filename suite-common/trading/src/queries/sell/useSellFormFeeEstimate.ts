import { useSelector, useStore } from 'react-redux';

import { selectIsDeviceConnected, selectSelectedDevice } from '@suite-common/device';
import {
    SILENT_QUERY_META,
    keepPreviousData,
    skipToken,
    tradingQueryKeys,
    useQuery,
} from '@suite-common/react-query';
import { getNetwork } from '@suite-common/wallet-config';
import {
    deriveTronColdRecipient,
    selectAccounts,
    selectAddressDisplayType,
} from '@suite-common/wallet-core';
import { AddressDisplayOptions } from '@suite-common/wallet-types';

import { type SellFormFeeEstimate } from '../../forms/sell/sellFormComposeUtils';
import {
    type SellFormSelectorState,
    selectSellFormAccount,
} from '../../forms/sell/sellFormSelectors';
import { getComposeAddressPlaceholder } from '../../utils/composeAddressPlaceholderUtils';

export const SELL_COMPOSE_QUERY_CONFIG = {
    retry: false,
    networkMode: 'always',
    meta: SILENT_QUERY_META,
    staleTime: Infinity,
    gcTime: 0,
} as const;

// TODO: share with the exchange form when it is rebuilt on a slice.
const deriveSellFormFeeEstimate = async (
    state: SellFormSelectorState,
): Promise<SellFormFeeEstimate | null> => {
    const account = selectSellFormAccount(state);

    if (!account) {
        return null;
    }

    const network = getNetwork(account.symbol);
    const device = selectSelectedDevice(state);
    const accounts = selectAccounts(state);
    const chunkify = selectAddressDisplayType(state) === AddressDisplayOptions.CHUNKED;

    const [address, recipient] = await Promise.all([
        getComposeAddressPlaceholder(account, network, device, accounts, chunkify),
        deriveTronColdRecipient({ account, network, accounts, device }),
    ]);

    return { accountKey: account.key, address, recipient };
};

export const useSellFormFeeEstimate = () => {
    const store = useStore<SellFormSelectorState>();
    const accountKey = useSelector(
        (state: SellFormSelectorState) => selectSellFormAccount(state)?.key,
    );
    const isDeviceConnected = useSelector(selectIsDeviceConnected);

    const { data } = useQuery({
        queryKey: [
            ...tradingQueryKeys.all(),
            'fee-estimate',
            'sell',
            accountKey,
            isDeviceConnected,
        ],
        queryFn: accountKey ? () => deriveSellFormFeeEstimate(store.getState()) : skipToken,
        ...SELL_COMPOSE_QUERY_CONFIG,
        placeholderData: keepPreviousData,
    });

    return data ?? undefined;
};
