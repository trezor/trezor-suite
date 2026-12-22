import { type TokenAddress } from '@suite-common/tokens';
import { type BaseCurrencyAmount } from '@suite-common/wallet-types';
import { asAmountUnit } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { AssetItemBalanceLayout, type AssetItemBalanceLayoutProps } from './AssetItemBalanceLayout';
import { AssetFiatValue } from '../AssetFiatValue';
import { AssetValue } from '../AssetValue';

export type AssetItemBalanceValue = {
    cryptoAmount: string | null;
    fiatAmount: BaseCurrencyAmount | null;
};

export type AssetItemBalanceProps = Pick<
    AssetItemBalanceLayoutProps,
    | 'width'
    | 'maxWidth'
    | 'isDisabled'
    | 'fiatAdornment'
    | 'fiatAmountTestId'
    | 'cryptoAmountTestId'
> & {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    balance: AssetItemBalanceValue;
};

export const AssetItemBalance = ({
    networkSymbol,
    contractAddress,
    balance: { cryptoAmount, fiatAmount },
    ...layoutProps
}: AssetItemBalanceProps) => (
    <AssetItemBalanceLayout
        {...layoutProps}
        fiatContent={<AssetFiatValue amount={fiatAmount} />}
        cryptoContent={
            <AssetValue
                amount={cryptoAmount === null ? null : asAmountUnit(new BigNumber(cryptoAmount))}
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                isCompact
            />
        }
    />
);
