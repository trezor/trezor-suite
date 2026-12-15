import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type Network, type NetworkAccount } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';

import { AddButton } from './AddButton';
import { AddCoinjoinAccountButton } from './AddCoinjoinAccountButton';
import { verifyAvailability } from '../verifyAvailability';

interface AddAccountButtonProps {
    deviceKey: DeviceKey | undefined;
    network: Network;
    selectedAccount?: NetworkAccount;
    scopedAccounts: Account[];
    onEnableAccount: (account: Account) => void;
    onAddNewAccount: () => void;
    isLoading?: boolean;
}

const AddDefaultAccountButton = ({
    deviceKey,
    scopedAccounts,
    onEnableAccount,
    onAddNewAccount,
    network,
    selectedAccount,
    isLoading,
}: AddAccountButtonProps) => {
    const defaultAccount = scopedAccounts.at(-1);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const handleClick = useCallback(() => {
        if (defaultAccount) {
            onEnableAccount(defaultAccount);
        } else {
            onAddNewAccount();
        }
    }, [defaultAccount, onEnableAccount, onAddNewAccount]);

    const unavailableCapability = selectedAccount?.accountType
        ? device?.unavailableCapabilities?.[selectedAccount?.accountType]
        : undefined;

    const disabledMessage = verifyAvailability({ scopedAccounts, unavailableCapability });

    return (
        <AddButton
            disabledMessage={disabledMessage && <Translation id={disabledMessage} />}
            networkName={network.name}
            onClick={handleClick}
            isLoading={isLoading}
        />
    );
};

export const AddAccountButton = ({
    deviceKey,
    network,
    selectedAccount,
    scopedAccounts,
    onEnableAccount,
    onAddNewAccount,
    isLoading,
}: AddAccountButtonProps) => {
    switch (selectedAccount?.accountType) {
        case 'coinjoin':
            return (
                <AddCoinjoinAccountButton
                    deviceKey={deviceKey}
                    network={network}
                    selectedAccount={selectedAccount}
                />
            );
        default:
            return (
                <AddDefaultAccountButton
                    deviceKey={deviceKey}
                    network={network}
                    selectedAccount={selectedAccount}
                    scopedAccounts={scopedAccounts}
                    onEnableAccount={onEnableAccount}
                    onAddNewAccount={onAddNewAccount}
                    isLoading={isLoading}
                />
            );
    }
};
