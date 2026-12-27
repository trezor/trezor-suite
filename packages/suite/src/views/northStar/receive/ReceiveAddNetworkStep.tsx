import { useId } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type DeviceRootState, selectSelectedDevice } from '@suite-common/device';
import { getNetwork } from '@suite-common/wallet-config';
import { Banner, Modal, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

import { ReceiveStepBody } from './ReceiveStepBody';
import {
    type MultichainAccountPreferencesRootState,
    selectEffectiveMultichainAccountPreferences,
} from '../multichainAccounts/multichainAccountPreferences';
import { updateMultichainAccountThunk } from '../multichainAccounts/multichainAccountThunks';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

type ReceiveAddNetworkStepProps = {
    multichainAccountId: MultichainAccountId;
    /** The account's number counted from zero, which the added network account must share. */
    accountIndex: number;
    accountName: string;
    networkSymbol: NetworkSymbol;
    onBack?: () => void;
    onClose: () => void;
};

/**
 * The account has no address on this network yet. Its keys come from the Trezor, so the network
 * is added through Suite's own flow, which needs the device connected.
 */
export const ReceiveAddNetworkStep = ({
    multichainAccountId,
    accountIndex,
    accountName,
    networkSymbol,
    onBack,
    onClose,
}: ReceiveAddNetworkStepProps) => {
    const device = useSelector((state: DeviceRootState) => selectSelectedDevice(state));
    const preferences = useSelector(
        (state: MultichainAccountPreferencesRootState) =>
            selectEffectiveMultichainAccountPreferences(state)[multichainAccountId],
    );
    const { dispatch } = useServices(injectDispatch);
    const titleId = useId();

    const network = getNetwork(networkSymbol);
    const isDeviceConnected = device?.connected === true;

    const addNetwork = () => {
        if (device === undefined) {
            return;
        }

        const addedNetworkSymbols = preferences?.addedNetworkSymbols ?? [];

        // The user asked for this network, so it stays listed in the account even while empty.
        if (!addedNetworkSymbols.includes(networkSymbol)) {
            dispatch(
                updateMultichainAccountThunk({
                    id: multichainAccountId,
                    changes: { addedNetworkSymbols: [...addedNetworkSymbols, networkSymbol] },
                }),
            );
        }

        onClose();
        dispatch(openModal({ type: 'add-account', device, symbol: networkSymbol, accountIndex }));
    };

    return (
        <Modal
            heading={
                <span id={titleId}>
                    <Translation
                        id="TR_NS_RECEIVE_ADD_NETWORK_HEADING"
                        values={{ network: network.name, account: accountName }}
                    />
                </span>
            }
            onCancel={onClose}
            onBackClick={onBack}
            data-testid="@north-star/receive/add-network"
            bottomContent={
                <>
                    <Modal.Button
                        onClick={addNetwork}
                        isDisabled={!isDeviceConnected}
                        data-testid="@north-star/receive/add-network/add"
                    >
                        <Translation id="TR_NS_RECEIVE_ADD_NETWORK" />
                    </Modal.Button>
                    <Modal.Button intent="neutral" priority="secondary" onClick={onClose}>
                        <Translation id="TR_NS_CANCEL" />
                    </Modal.Button>
                </>
            }
        >
            <ReceiveStepBody labelledBy={titleId}>
                <Paragraph typographyStyle="body-md">
                    <Translation
                        id="TR_NS_RECEIVE_ADD_NETWORK_TEXT"
                        values={{ network: network.name, account: accountName }}
                    />
                </Paragraph>
                {!isDeviceConnected && (
                    <div role="alert">
                        <Banner
                            intent="warning"
                            description={<Translation id="TR_NS_RECEIVE_CONNECT_TREZOR" />}
                            data-testid="@north-star/receive/add-network/disconnected"
                        />
                    </div>
                )}
            </ReceiveStepBody>
        </Modal>
    );
};
