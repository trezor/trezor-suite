import { useSelector } from 'react-redux';

import { setConnectionModal, setConnectionMode } from '@suite/device';
import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { selectSelectedDevice } from '@suite-common/device';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import { Button } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { PlusIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { useReceiveContext } from '../ReceiveContext/receiveContext';

type ReceiveAccountAddButtonProps = {
    networkSymbol: NetworkSymbol | undefined;
};

export const ReceiveAccountAddButton = ({ networkSymbol }: ReceiveAccountAddButtonProps) => {
    const device = useSelector(selectSelectedDevice);
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);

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
