import { setConnectionModal, setConnectionMode } from '@suite/device';
import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { cryptoIdToNetworkSymbol, parseCryptoId, useTradingUtils } from '@suite-common/trading';
import { changeCoinVisibilityThunk, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { useTradingReceiveAddressValues } from '../useTradingReceiveAddressValues';

type TradingReceiveAccountActivateNetworkButtonProps = {
    deviceKey: DeviceKey | undefined;
};

export const TradingReceiveAccountActivateNetworkButton = ({
    deviceKey,
}: TradingReceiveAccountActivateNetworkButtonProps) => {
    const { cryptoId } = useTradingReceiveAddressValues();

    const { dispatch } = useServices(injectDispatch);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isDiscoveryRunning = useSelector(state => selectHasRunningDiscovery(state, deviceKey));
    const { cryptoIdToPlatformName, cryptoIdToCoinName } = useTradingUtils();

    const symbol = cryptoIdToNetworkSymbol(cryptoId);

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

        if (!symbol) {
            return;
        }

        dispatch(changeCoinVisibilityThunk({ symbol, shouldBeVisible: true }));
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
