import { AccountLabeling } from '@suite/account';
import { Address } from '@suite/address';
import { selectAccounts } from '@suite-common/wallet-core';
import { findAccountsByAddress } from '@suite-common/wallet-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

type AddressLabelingProps = {
    symbol: NetworkSymbol;
    address?: string | null;
    knownOnly?: boolean;
    /** Whether an address that belongs to no account is shortened; a transaction row shows it in full. */
    isAddressTruncated?: boolean;
};

export const AccountLabelForOwnAddress = ({
    symbol,
    address,
    knownOnly,
    isAddressTruncated = true,
}: AddressLabelingProps) => {
    const accounts = useSelector(selectAccounts);

    if (!address || !symbol) {
        return null;
    }

    const relevantAccounts = findAccountsByAddress(symbol, address, accounts);

    const firstAccount = relevantAccounts[0];

    if (!firstAccount) {
        if (knownOnly) {
            return null;
        }

        return isAddressTruncated ? (
            <Address value={address} isTruncated />
        ) : (
            <Address value={address} />
        );
    }

    return (
        <AccountLabeling account={firstAccount} accountTypeBadgeSize="small" showAccountTypeBadge />
    );
};
