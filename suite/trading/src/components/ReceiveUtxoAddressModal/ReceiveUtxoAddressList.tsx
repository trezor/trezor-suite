import { type ReactNode } from 'react';

import { type Account } from '@suite-common/wallet-types';
import { type Address } from '@trezor/blockchain-link-types';
import { CardList, Column, Text } from '@trezor/components';

import { ReceiveUtxoAddressOption } from './ReceiveUtxoAddressOption';

type ReceiveUtxoAddressListProps = {
    account: Account;
    addresses: Address[];
    addressLabels: Record<string, string | null>;
    title: ReactNode;
    onSelect: (address: string) => void;
};

export const ReceiveUtxoAddressList = ({
    account,
    addresses,
    addressLabels,
    title,
    onSelect,
}: ReceiveUtxoAddressListProps) => {
    if (addresses.length === 0) {
        return null;
    }

    return (
        <Column gap={12}>
            <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                {title}
            </Text>

            <CardList>
                {addresses.map(address => (
                    <ReceiveUtxoAddressOption
                        key={address.address}
                        account={account}
                        address={address}
                        label={addressLabels[address.address] ?? undefined}
                        onSelect={onSelect}
                    />
                ))}
            </CardList>
        </Column>
    );
};
