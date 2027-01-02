import { useSelector } from 'react-redux';

import { AssetPickerEmpty } from '@suite/assets';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import {
    type AccountsRootState,
    selectHasRunningDiscovery,
    selectVisibleDeviceAccountsByNetworkSymbol,
} from '@suite-common/wallet-core';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    selectProtocol,
    selectProtocolSendFormNetworkSymbol,
} from '#src/selectors/suite/protocolSelectors';
import { globalSendReceiveFiltersSelectors } from '#src/slices/wallet/globalSendReceiveFilters';

export function GlobalSendEmptyState() {
    const filledSearch = useSelector(globalSendReceiveFiltersSelectors.filledSearch);
    const { scheme, shouldFill } = useSelector(selectProtocol).sendForm;
    const protocolSymbol = useSelector(selectProtocolSendFormNetworkSymbol);
    const hasNetworkAccount = useSelector(
        (state: AccountsRootState & DeviceRootState) =>
            selectVisibleDeviceAccountsByNetworkSymbol(state, protocolSymbol).length > 0,
    );
    const device = useSelector(selectSelectedDevice);
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { NetworkNameFormatter } = useFormatters();
    const { dispatch } = useServices(injectDispatch);

    const shouldShowNetworkActivation = !!scheme && !!shouldFill && !filledSearch;
    if (!shouldShowNetworkActivation) {
        const heading = filledSearch ? 'TR_ACCOUNT_SEARCH_NO_RESULTS' : 'TR_ACCOUNT_NO_ACCOUNTS';

        return <AssetPickerEmpty heading={<Translation id={heading} />} />;
    }

    const network = protocolSymbol ? <NetworkNameFormatter value={protocolSymbol} /> : undefined;

    if (hasNetworkAccount) {
        return (
            <AssetPickerEmpty
                heading={<Translation id="TR_ACCOUNT_SEARCH_NO_BALANCE" values={{ network }} />}
            />
        );
    }

    const openActivateNetworkModal = () => {
        if (!protocolSymbol || !device) {
            return;
        }

        dispatch(openModal({ type: 'add-account', symbol: protocolSymbol, device }));
    };

    return (
        <AssetPickerEmpty
            heading={
                <Translation id="TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_TITLE" values={{ network }} />
            }
            description={<Translation id="TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_DESC" />}
            action={
                <Button
                    onClick={openActivateNetworkModal}
                    isLoading={isDiscoveryRunning}
                    intent="neutral"
                    priority="secondary"
                >
                    <Translation id="TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_CTA" values={{ network }} />
                </Button>
            }
        />
    );
}
