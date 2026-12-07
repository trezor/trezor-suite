import { Address } from '@suite/address';
import { selectAccounts } from '@suite-common/wallet-core';
import { findAccountsByAddress } from '@suite-common/wallet-utils';
import type { NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { AccountLabeling } from './AccountLabeling';

type AddressLabelingProps = {
    symbol: NetworkSymbol;
    address?: string | null;
    knownOnly?: boolean;
};

export const AccountLabelForOwnAddress = ({ symbol, address, knownOnly }: AddressLabelingProps) => {
    const accounts = useSelector(selectAccounts);

    if (!address || !symbol) {
        return null;
    }

    const relevantAccounts = findAccountsByAddress(symbol, address, accounts);

    const firstAccount = relevantAccounts[0];

    if (!firstAccount) {
        return !knownOnly ? <Address value={address} isTruncated /> : null;
    }

    return (
        <AccountLabeling account={firstAccount} accountTypeBadgeSize="small" showAccountTypeBadge />
    );
};
