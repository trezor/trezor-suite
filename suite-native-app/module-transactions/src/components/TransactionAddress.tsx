import { useSelector } from 'react-redux';

import { type DeviceRootState, selectSelectedDeviceKey } from '@suite-common/device';
import {
    type AccountsRootState,
    selectDeviceAccountByDescriptorAndNetworkSymbol,
} from '@suite-common/wallet-core';
import { type TxTargetId } from '@suite-common/wallet-types';
import { isUtxoBased } from '@suite-common/wallet-utils';
import { AddressLabel } from '@suite-native/address';
import { HStack, Text, VStack } from '@suite-native/atoms';
import { ClipboardCopyMenu } from '@suite-native/clipboard';
import { isDebugEnv } from '@suite-native/config';
import { AddressFormatter } from '@suite-native/formatters';
import { type CombinedLabelingState, selectIsLabellingAllowed } from '@suite-native/labeling';
import { TransactionOutputLabelEditable } from '@suite-native/transactions';
import type { StaticSessionId } from '@trezor/connect';
import { type AccountDescriptor } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';

type TransactionAddressProps = {
    address: string;
    txTargetId: TxTargetId;
    txId: string;
    deviceStaticSessionId: StaticSessionId;
    showLabels?: boolean;
    accountDescriptor: AccountDescriptor;
    networkSymbol: NetworkSymbol;
};

export const TransactionAddress = ({
    deviceStaticSessionId,
    txId,
    txTargetId,
    address,
    accountDescriptor,
    networkSymbol,
    showLabels,
}: TransactionAddressProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isLabellingAllowed = useSelector((state: CombinedLabelingState) =>
        selectIsLabellingAllowed(state, selectedDeviceKey),
    );

    const account = useSelector((state: AccountsRootState & DeviceRootState) =>
        selectDeviceAccountByDescriptorAndNetworkSymbol(
            state,
            accountDescriptor,
            networkSymbol,
            selectedDeviceKey,
        ),
    );
    const isUtxoBasedAccount = account !== null && isUtxoBased(account);

    return (
        <VStack alignItems="flex-start">
            <HStack spacing={4}>
                <ClipboardCopyMenu value={address}>
                    <AddressLabel
                        address={address}
                        deviceStaticSessionId={deviceStaticSessionId}
                        deviceKey={selectedDeviceKey}
                        fallback={<AddressFormatter key={address} value={address} format="long" />}
                    />
                </ClipboardCopyMenu>

                {isUtxoBasedAccount && isLabellingAllowed && isDebugEnv() && (
                    <Text>[{`${txTargetId}`}]</Text>
                )}
            </HStack>

            {showLabels && (
                <TransactionOutputLabelEditable
                    txId={txId}
                    txTargetId={txTargetId}
                    deviceStaticSessionId={deviceStaticSessionId}
                    deviceKey={selectedDeviceKey}
                    accountDescriptor={accountDescriptor}
                    networkSymbol={networkSymbol}
                />
            )}
        </VStack>
    );
};
