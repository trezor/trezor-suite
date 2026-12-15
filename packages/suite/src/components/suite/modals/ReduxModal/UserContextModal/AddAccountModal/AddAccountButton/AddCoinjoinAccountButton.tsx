import { useState } from 'react';
import { useSelector } from 'react-redux';

import { createCoinjoinAccountThunk } from '@suite/coinjoin';
import { Translation } from '@suite/intl';
import { openDeferredModal, openModal } from '@suite/modal';
import { selectIsTorEnabled } from '@suite/tor';
import { toggleTorThunk } from '@suite/tor-desktop';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { RequestEnableTorResponse } from '@suite-common/suite-config';
import { type DeviceKey } from '@suite-common/suite-types';
import { isDevEnv } from '@suite-common/suite-utils';
import { type Network, type NetworkAccount } from '@suite-common/wallet-config';
import { selectAccounts } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { isDesktop } from '@trezor/env-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';
import { resolveAfter } from '@trezor/utils';

import { AddButton } from './AddButton';

interface VerifyAvailabilityProps {
    coinjoinAccounts: Account[];
    symbol: NetworkSymbol;
}

const verifyAvailability = ({ coinjoinAccounts, symbol }: VerifyAvailabilityProps) => {
    if (coinjoinAccounts.length > 0) {
        return <Translation id="MODAL_ADD_ACCOUNT_COINJOIN_LIMIT_EXCEEDED" />;
    }
    // regtest coinjoin account enabled in web app for development
    if (!isDesktop() && !(isDevEnv && symbol === 'regtest')) {
        return <Translation id="MODAL_ADD_ACCOUNT_COINJOIN_DESKTOP_ONLY" />;
    }
};

interface AddCoinjoinAccountProps {
    deviceKey: DeviceKey | undefined;
    network: Network;
    selectedAccount: NetworkAccount;
}

export const AddCoinjoinAccountButton = ({
    deviceKey,
    network,
    selectedAccount,
}: AddCoinjoinAccountProps) => {
    const [isLoading, setIsLoading] = useState(false);

    const isTorEnabled = useSelector(selectIsTorEnabled);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const accounts = useSelector(selectAccounts);
    const { dispatch } = useServices(injectDispatch);

    if (!device) {
        return null;
    }

    const coinjoinAccounts = accounts.filter(
        a =>
            a.deviceState === device?.state?.staticSessionId &&
            a.symbol === network.symbol &&
            a.accountType === selectedAccount.accountType,
    );

    const disabledMessage = verifyAvailability({ coinjoinAccounts, symbol: network.symbol });

    const onCreateCoinjoinAccountClick = async () => {
        const createAccount = async () => {
            await dispatch(createCoinjoinAccountThunk(network, selectedAccount, deviceKey));
            setIsLoading(false);
        };

        setIsLoading(true);
        // Checking if Tor is enable and if not open modal to force the user to enable it to use coinjoin.
        // Tor only works in desktop so checking we are running desktop.
        if (!isTorEnabled && isDesktop()) {
            const continueWithTor = await dispatch(
                openDeferredModal({ type: 'request-enable-tor' }),
            );
            if (continueWithTor === RequestEnableTorResponse.Back) {
                // Going back to the previous screen.
                dispatch(
                    openModal({
                        type: 'add-account',
                        device,
                    }),
                );

                return;
            }
            if (continueWithTor === RequestEnableTorResponse.Skip) {
                await createAccount();

                return;
            }

            // Triggering Tor process and displaying Tor loading to give user feedback of Tor progress.
            dispatch(toggleTorThunk(true));
            const isTorLoaded = await dispatch(openDeferredModal({ type: 'tor-loading' }));
            // When Tor was not loaded it means there was an error or user canceled it, stop the coinjoin account activation.
            if (!isTorLoaded) return;
        }
        await resolveAfter(1000); // TODO fix properly: https://github.com/trezor/trezor-suite/issues/6902
        await createAccount();
    };

    return (
        <AddButton
            disabledMessage={disabledMessage}
            onClick={onCreateCoinjoinAccountClick}
            isLoading={isLoading}
            networkName={network.name}
        />
    );
};
