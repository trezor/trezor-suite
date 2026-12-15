import { Address } from '@suite/address';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { type ArrayElement, exhaustive } from '@trezor/type-utils';

import { AccountLabelForOwnAddress } from '#src/components/suite/labeling/AccountLabelForOwnAddress';

type TokenTransfer = ArrayElement<WalletAccountTransaction['tokens']>;

interface TokenTransferAddressLabelProps {
    symbol: NetworkSymbol;
    transfer: TokenTransfer;
}

export const TokenTransferAddressLabel = ({ symbol, transfer }: TokenTransferAddressLabelProps) => {
    switch (transfer.type) {
        case 'sent':
            return (
                <AccountLabelForOwnAddress
                    isAddressTruncated={false}
                    address={transfer.to}
                    symbol={symbol}
                />
            );
        case 'recv':
            return (
                <AccountLabelForOwnAddress
                    isAddressTruncated={false}
                    address={transfer.from}
                    symbol={symbol}
                />
            );
        case 'self':
            // A token sent to the account itself went to its own address, shown in full.
            return <Address value={transfer.to} />;
        case 'unknown':
            return <Address value={transfer.to} />;
        default:
            return exhaustive(transfer.type);
    }
};
