import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type DeviceRootState } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';

import { useReceiveContext } from '../ReceiveContext/receiveContext';

type ReceiveAccountExternalButtonProps = {
    deviceKey: DeviceKey | undefined;
};

export const ReceiveAccountExternalButton = ({ deviceKey }: ReceiveAccountExternalButtonProps) => {
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );

    const receiveContext = useReceiveContext();

    return (
        <Button
            data-testid="@trading/receive-account-modal/use-external-account"
            intent="neutral"
            priority="secondary"
            isDisabled={isDiscoveryRunning}
            onClick={() => receiveContext.open('customAddressModal')}
        >
            <Translation id="TR_TRADING_RECEIVE_USE_EXTERNAL_ACCOUNT" />
        </Button>
    );
};
