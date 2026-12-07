import { type TokenAddress } from '@suite-common/tokens';
import { type AssetBalance } from '@suite-common/wallet-types';
import { asAmountUnit } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import { AssetItemBalanceLayout, type AssetItemBalanceLayoutProps } from './AssetItemBalanceLayout';
import { AssetFiatValue } from '../AssetFiatValue';
import { AssetValue } from '../AssetValue';

export type AssetItemBalanceProps = Pick<
    AssetItemBalanceLayoutProps,
    'width' | 'maxWidth' | 'isDisabled'
> & {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    balance: AssetBalance;
    fiatAmountTestId?: string;
    cryptoAmountTestId?: string;
};

export const AssetItemBalance = ({
    networkSymbol,
    contractAddress,
    balance: { cryptoAmount, fiatAmount },
    isDisabled,
    fiatAmountTestId,
    cryptoAmountTestId,
    width,
    maxWidth,
}: AssetItemBalanceProps) => {
    const fiatValue = <AssetFiatValue amount={fiatAmount} />;
    const cryptoValue = (
        <AssetValue
            amount={asAmountUnit(new BigNumber(cryptoAmount))}
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            isCompact
        />
    );

    return (
        <AssetItemBalanceLayout
            width={width}
            maxWidth={maxWidth}
            isDisabled={isDisabled}
            primaryTestId={fiatAmountTestId}
            secondaryTestId={cryptoAmountTestId}
            primaryContent={fiatValue}
            secondaryContent={cryptoValue}
        />
    );
};
