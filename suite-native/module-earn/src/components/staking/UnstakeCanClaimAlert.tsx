import { BASE_CRYPTO_MAX_DISPLAYED_DECIMALS, useFormatters } from '@suite-common/formatters';
import { BannerInline } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

type UnstakeCanClaimAlertProps = {
    claimableAmount: string;
    symbol: NetworkSymbol;
};

export const UnstakeCanClaimAlert = ({ claimableAmount, symbol }: UnstakeCanClaimAlertProps) => {
    const { CryptoAmountFormatter: amountFormatter } = useFormatters();

    return (
        <BannerInline
            intent="info"
            title={
                <Translation
                    id="earn.unstakeFlowScreen.canClaimWarning"
                    values={{
                        amount: amountFormatter.format(claimableAmount, {
                            isBalance: true,
                            maxDisplayedDecimals: BASE_CRYPTO_MAX_DISPLAYED_DECIMALS,
                            symbol,
                            isEllipsisAppended: false,
                        }),
                    }}
                />
            }
        />
    );
};
