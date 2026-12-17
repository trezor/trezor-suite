import { toTokenAddress } from '@suite-common/tokens';
import { type TextProps } from '@suite-native/atoms';
import {
    CompactCryptoAmountFormatter,
    CompactTokenAmountFormatter,
    type DiscreetMode,
    ExactTokenAmountFormatter,
    asDecimalTokenAmount,
} from '@suite-native/formatters';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type YieldFormattedAmountValue = {
    value: string;
    tokenContract?: string | null;
    isExactTokenAmount?: boolean;
};

type YieldFormattedAmountProps = YieldFormattedAmountValue & {
    networkSymbol: NetworkSymbol;
    discreetMode?: DiscreetMode;
} & Pick<
        TextProps,
        | 'adjustsFontSizeToFit'
        | 'color'
        | 'ellipsizeMode'
        | 'numberOfLines'
        | 'style'
        | 'textAlign'
        | 'variant'
    >;

export const YieldFormattedAmount = ({
    networkSymbol,
    tokenContract,
    isExactTokenAmount,
    value,
    // Keep transaction amounts and allowance limits readable during yield actions.
    discreetMode = 'disabled',
    ...textProps
}: YieldFormattedAmountProps) => {
    if (tokenContract) {
        const TokenAmountFormatter = isExactTokenAmount
            ? ExactTokenAmountFormatter
            : CompactTokenAmountFormatter;

        return (
            <TokenAmountFormatter
                networkSymbol={networkSymbol}
                contractAddress={toTokenAddress(tokenContract)}
                value={asDecimalTokenAmount(value)}
                discreetMode={discreetMode}
                {...textProps}
            />
        );
    }

    return (
        <CompactCryptoAmountFormatter
            value={value}
            symbol={networkSymbol}
            discreetMode={discreetMode}
            {...textProps}
        />
    );
};
