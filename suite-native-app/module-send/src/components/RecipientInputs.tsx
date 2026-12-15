import React from 'react';
import { LinearTransition } from 'react-native-reanimated';
import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { AnimatedView, CardDivider, VStack } from '@suite-native/atoms';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { AddressInput } from './AddressInput';
import { AmountInputs } from './AmountInputs';
import { DestinationTagInput } from './DestinationTagInput';

type RecipientInputsProps = {
    deviceKey: DeviceKey | undefined;
    index: number;
    accountKey: AccountKey;
    maxSpendableAmount?: string;
    onQrNetworkMismatch?: (qrNetworkSymbol: NetworkSymbol | null) => void;
};
export const RecipientInputs = ({
    deviceKey,
    index,
    accountKey,
    maxSpendableAmount,
    onQrNetworkMismatch,
}: RecipientInputsProps) => {
    const account = useSelector((state: AccountsRootState) =>
        selectAccountByKey(state, accountKey),
    );

    if (!account) return null;

    const hasDestinationTag = account.networkType === 'ripple' || account.networkType === 'stellar';

    return (
        <VStack spacing="sp16">
            <AddressInput
                deviceKey={deviceKey}
                index={index}
                accountKey={accountKey}
                onQrNetworkMismatch={onQrNetworkMismatch}
            />
            <CardDivider />
            <AmountInputs index={index} maxSpendableAmount={maxSpendableAmount} />
            {hasDestinationTag && (
                <AnimatedView layout={LinearTransition}>
                    <VStack spacing="sp16">
                        <CardDivider />
                        <DestinationTagInput networkSymbol={account.symbol} />
                    </VStack>
                </AnimatedView>
            )}
        </VStack>
    );
};
