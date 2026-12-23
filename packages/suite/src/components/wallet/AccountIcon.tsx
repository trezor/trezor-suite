import { useSelector } from 'react-redux';

import { isGroupableEvmAccount, selectIsEvmAccountEnabled } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { TokenIcon } from '@trezor/product-components';

import { EvmAccountIcon } from './EvmAccountIcon';

type AccountIconProps = {
    account: Account;
    size: 20 | 24 | 32 | 40;
};

export const AccountIcon = ({ account, size }: AccountIconProps) =>
    useSelector(selectIsEvmAccountEnabled) && isGroupableEvmAccount(account) ? (
        <EvmAccountIcon size={size} />
    ) : (
        <TokenIcon size={size} networkSymbol={account.symbol} />
    );
