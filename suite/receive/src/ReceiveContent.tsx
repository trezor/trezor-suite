import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type DeviceRootState } from '@suite-common/device';
import {
    getNetwork,
    getNetworkDisplaySymbol,
    getNetworkFeatures,
} from '@suite-common/wallet-config';
import { type AccountsRootState, selectDeviceKeyByAccountKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { Banner, Column, H2, Icon, Row, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { AddressHistory } from './AddressHistory';
import { NewestAddressCard } from './NewestAddressCard';
import { type ReceiveAmountComponent } from './receive';
import { useReceiveDisabled } from './useReceiveDisabled';
import { AddressCopiedModal } from './verification/AddressCopiedModal';
import { showAddressThunk } from './verification/showAddressThunk';

export type ReceiveContentProps = {
    account: Account;
    locked: boolean;
    AmountComponent: ReceiveAmountComponent;
};

export const ReceiveContent = ({ account, locked, AmountComponent }: ReceiveContentProps) => {
    const { dispatch } = useServices(injectDispatch);
    const deviceKey = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectDeviceKeyByAccountKey(state, account.key),
    );
    const { isReceiveDisabled, receiveDisabledTooltipContent } = useReceiveDisabled(deviceKey);

    // Copying an address is the entry point to verification, so the cards report the copied path
    // here and the prompt offers to verify that exact address.
    const [promptedAddressPath, setPromptedAddressPath] = useState<string | undefined>();

    // Which address is being confirmed on the device, shared by the cards so the verifying button
    // shows a spinner while the others are disabled.
    const [verifyingAddressPath, setVerifyingAddressPath] = useState<string | undefined>();

    const supportsTokens = useMemo(
        () => getNetworkFeatures(account.symbol).includes('tokens'),
        [account.symbol],
    );

    const networkName = getNetwork(account.symbol).name;
    const networkDisplaySymbol = getNetworkDisplaySymbol(account.symbol);

    const handleVerifyAddress = async (path: string) => {
        if (verifyingAddressPath !== undefined) {
            return;
        }

        setVerifyingAddressPath(path);

        try {
            await dispatch(showAddressThunk({ path, deviceKey }));
        } finally {
            setVerifyingAddressPath(undefined);
        }
    };

    const dismissVerificationPrompt = () => setPromptedAddressPath(undefined);

    return (
        <Column gap={24} alignItems="stretch">
            {account.networkType === 'ethereum' && account.symbol !== 'eth' && (
                <Banner
                    icon
                    intent="info"
                    title={
                        <Translation
                            id="TR_EVM_EXPLANATION_TITLE"
                            values={{ network: networkName }}
                        />
                    }
                    description={
                        <Translation
                            id="TR_EVM_EXPLANATION_RECEIVE_FEE_DESCRIPTION"
                            values={{ network: networkName, networkDisplaySymbol }}
                        />
                    }
                />
            )}

            <Row gap={4} alignItems="flex-start">
                <H2>
                    {supportsTokens ? (
                        <Translation id="RECEIVE_TITLE_ASSETS" values={{ network: networkName }} />
                    ) : (
                        <Translation id="RECEIVE_TITLE" values={{ networkDisplaySymbol }} />
                    )}
                </H2>
                {supportsTokens && (
                    <Tooltip
                        content={
                            <Translation
                                id="RECEIVE_ASSETS_TOOLTIP"
                                values={{
                                    networkDisplaySymbol,
                                    network: networkName,
                                }}
                            />
                        }
                    >
                        <Icon as={InfoIcon} size={16} intent="neutral" priority="secondary" />
                    </Tooltip>
                )}
            </Row>

            <NewestAddressCard
                accountKey={account.key}
                disabled={locked}
                isReceiveDisabled={isReceiveDisabled}
                receiveDisabledReason={receiveDisabledTooltipContent}
                verifyingAddressPath={verifyingAddressPath}
                onCopied={setPromptedAddressPath}
                onVerify={handleVerifyAddress}
            />

            <AddressHistory
                accountKey={account.key}
                deviceKey={deviceKey}
                disabled={locked}
                isReceiveDisabled={isReceiveDisabled}
                receiveDisabledReason={receiveDisabledTooltipContent}
                verifyingAddressPath={verifyingAddressPath}
                AmountComponent={AmountComponent}
                onCopied={setPromptedAddressPath}
                onVerify={handleVerifyAddress}
            />

            <AddressCopiedModal
                addressPath={promptedAddressPath}
                isVerifying={
                    promptedAddressPath !== undefined &&
                    verifyingAddressPath === promptedAddressPath
                }
                onVerify={handleVerifyAddress}
                onDismiss={dismissVerificationPrompt}
            />
        </Column>
    );
};
