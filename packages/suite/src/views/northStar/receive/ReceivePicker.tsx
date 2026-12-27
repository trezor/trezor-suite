import { useState } from 'react';
import { useSelector } from 'react-redux';

import { type DeviceRootState } from '@suite-common/device';
import { type NetworksRootState } from '@suite-common/networks';
import {
    type AccountsRootState,
    type WalletSettingsRootState,
    selectAccounts,
    selectEnabledSupportedNetworks,
} from '@suite-common/wallet-core';

import { useStartSendReceiveWithAnalytics } from '#src/components/suite/layouts/SuiteLayout/PageHeader/GlobalSendReceive/hooks/useStartSendReceiveWithAnalytics';

import { ReceiveAddNetworkStep } from './ReceiveAddNetworkStep';
import { ReceiveAssetStep } from './ReceiveAssetStep';
import { ReceiveConfirmStep } from './ReceiveConfirmStep';
import { getMissingNetworkSymbols } from './receiveNotices';
import { type ReceiveChoice, getRequestedChoice } from './receiveTypes';
import { pickFlowAccount } from '../actions/flowUtils';
import { type MultichainAccount } from '../multichainAccounts/multichainAccountTypes';
import { type FlowRequest } from '../state/northStarSlice';

type ReceivePickerProps = {
    account: MultichainAccount;
    request: FlowRequest;
    /** Back to choosing the account, when there was a choice. */
    onBack?: () => void;
    onClose: () => void;
};

type EnabledNetworksState = DeviceRootState & NetworksRootState & WalletSettingsRootState;

/**
 * Receive for one multi-chain account: pick the asset, read which network its address is on, and
 * only then go to Suite's receive flow. A network the account is not on yet is added first.
 */
export const ReceivePicker = ({ account, request, onBack, onClose }: ReceivePickerProps) => {
    const networkAccounts = useSelector((state: AccountsRootState) => selectAccounts(state));
    const enabledNetworkSymbols = useSelector((state: EnabledNetworksState) =>
        selectEnabledSupportedNetworks(state),
    );
    const { startReceive } = useStartSendReceiveWithAnalytics();

    // Hidden networks and switched-off address types keep their network account, so they are
    // neither offered for receiving nor offered to be added again.
    const receivingAccounts = networkAccounts.filter(({ key }) =>
        account.accountKeys.includes(key),
    );
    const existingNetworkSymbols = networkAccounts
        .filter(({ key }) => account.allAccountKeys.includes(key))
        .map(({ symbol }) => symbol);
    const missingNetworkSymbols = getMissingNetworkSymbols({
        enabledNetworkSymbols,
        accountNetworkSymbols: existingNetworkSymbols,
    });
    const emptyNetworkSymbols = [...new Set(receivingAccounts.map(({ symbol }) => symbol))].filter(
        networkSymbol => !account.networkSymbols.includes(networkSymbol),
    );

    // A request that names the asset skips the list and has no list to go back to.
    const requestedChoice = getRequestedChoice({
        request,
        receivingNetworkSymbols: receivingAccounts.map(({ symbol }) => symbol),
    });
    const [choice, setChoice] = useState<ReceiveChoice | null>(requestedChoice);

    const backToList = requestedChoice === null ? () => setChoice(null) : onBack;

    if (choice === null) {
        return (
            <ReceiveAssetStep
                assets={account.assets}
                emptyNetworkSymbols={emptyNetworkSymbols}
                missingNetworkSymbols={missingNetworkSymbols}
                onSelect={setChoice}
                onBack={onBack}
                onClose={onClose}
            />
        );
    }

    if (choice.kind === 'network') {
        return (
            <ReceiveAddNetworkStep
                multichainAccountId={account.id}
                accountIndex={account.index}
                accountName={account.name}
                networkSymbol={choice.networkSymbol}
                onBack={backToList}
                onClose={onClose}
            />
        );
    }

    const networkAccount = pickFlowAccount({
        kind: 'receive',
        accounts: receivingAccounts,
        asset: choice,
        accountType: request.accountType,
    });

    if (networkAccount === undefined) {
        return null;
    }

    return (
        <ReceiveConfirmStep
            networkAccount={networkAccount}
            contractAddress={choice.contractAddress}
            addressTypeCount={
                receivingAccounts.filter(({ symbol }) => symbol === choice.networkSymbol).length
            }
            onConfirm={() => {
                onClose();
                startReceive(networkAccount);
            }}
            onBack={backToList}
            onClose={onClose}
        />
    );
};
