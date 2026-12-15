import { useSelector } from 'react-redux';

import { type CryptoId } from 'invity-api';

import { setConnectionModal, setConnectionMode } from '@suite/device';
import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { cryptoIdToNetworkSymbol, parseCryptoId, useTradingUtils } from '@suite-common/trading';
import {
    type DiscoveryRootState,
    changeCoinVisibilityThunk,
    selectHasRunningDiscovery,
} from '@suite-common/wallet-core';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type ReceiveAccountActivateNetworkButtonProps = {
    deviceKey: DeviceKey | undefined;
    cryptoId: CryptoId;
};

export const ReceiveAccountActivateNetworkButton = ({
    deviceKey,
    cryptoId,
}: ReceiveAccountActivateNetworkButtonProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );

    const { dispatch } = useServices(injectDispatch);
    const { cryptoIdToPlatformName, cryptoIdToCoinName } = useTradingUtils();

    const networkSymbol = cryptoIdToNetworkSymbol(cryptoId);
    const { networkId, contractAddress } = parseCryptoId(cryptoId);
    const network = contractAddress
        ? cryptoIdToPlatformName(networkId)
        : cryptoIdToCoinName(networkId);

    const onClick = () => {
        if (!device?.connected) {
            if (device?.descriptor?.apiType === 'bluetooth') {
                dispatch(setConnectionMode('bluetooth'));
            }

            dispatch(setConnectionModal(true));

            return;
        }

        if (!networkSymbol) {
            return;
        }

        dispatch(changeCoinVisibilityThunk({ symbol: networkSymbol, shouldBeVisible: true }));
    };

    return (
        <Button
            data-testid="@trading/receive-account-modal/activate-network"
            isLoading={isDiscoveryRunning}
            onClick={onClick}
        >
            <Translation id="TR_ACCOUNT_SEARCH_ACTIVATE_NETWORK_CTA" values={{ network }} />
        </Button>
    );
};
