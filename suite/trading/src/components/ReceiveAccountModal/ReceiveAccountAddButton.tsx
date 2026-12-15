import { useSelector } from 'react-redux';

import { setConnectionModal, setConnectionMode } from '@suite/device';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type DiscoveryRootState, selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { PlusIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useReceiveContext } from '../ReceiveContext/receiveContext';

type ReceiveAccountAddButtonProps = {
    deviceKey: DeviceKey | undefined;
    networkSymbol: NetworkSymbol | undefined;
};

export const ReceiveAccountAddButton = ({
    deviceKey,
    networkSymbol,
}: ReceiveAccountAddButtonProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isDiscoveryRunning = useSelector((state: DiscoveryRootState & DeviceRootState) =>
        selectHasRunningDiscovery(state, deviceKey),
    );

    const { dispatch } = useServices(injectDispatch);
    const receiveContext = useReceiveContext();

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

        receiveContext.close();

        dispatch(
            openModal({
                type: 'add-account',
                device,
                symbol: networkSymbol,
                isCoinjoinDisabled: true,
                isBackClickDisabled: true,
                onConfirm: () => {
                    receiveContext.open('accountModal');
                },
            }),
        );
    };

    return (
        <Button
            data-testid="@trading/receive-account-modal/add-account"
            iconLeft={PlusIcon}
            intent="neutral"
            priority="secondary"
            isDisabled={isDiscoveryRunning}
            onClick={onClick}
        >
            <Translation id="TR_TRADING_RECEIVE_ADD_ACCOUNT" />
        </Button>
    );
};
