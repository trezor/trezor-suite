import { Translation } from '@suite/intl';
import { useTokenMetadata } from '@suite-common/token';
import { type TokenAddress } from '@suite-common/tokens';
import { isAllowanceUnlimited } from '@suite-common/wallet-utils';
import { Spinner, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type TypographyStyle } from '@trezor/theme';

import { FormattedCryptoAmount } from '#src/components/suite/FormattedCryptoAmount';

type AllowanceAmountProps = {
    amount: string;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress;
    isCompact?: boolean;
    typographyStyle?: TypographyStyle;
    isLoading?: boolean;
    hasError?: boolean;
    'data-testid'?: string;
};

export const AllowanceAmount = ({
    amount,
    networkSymbol,
    contractAddress,
    isCompact = false,
    typographyStyle = 'body-md',
    isLoading = false,
    hasError = false,
    'data-testid': dataTest,
}: AllowanceAmountProps) => {
    const token = useTokenMetadata(networkSymbol, contractAddress);

    if (isLoading) {
        return <Spinner size={16} isDisabled />;
    }

    // Without decimals the amount cannot be scaled, so show nothing rather than a wrong number.
    if (hasError || token?.decimals === undefined) {
        return <Text typographyStyle={typographyStyle}>-</Text>;
    }

    if (isAllowanceUnlimited({ amount, decimals: token.decimals })) {
        return (
            <Text typographyStyle={typographyStyle}>
                <Translation id="TR_APPROVE_AMOUNT_UNLIMITED" />
            </Text>
        );
    }

    return (
        <Text typographyStyle={typographyStyle}>
            <FormattedCryptoAmount
                value={amount}
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                isCompact={isCompact}
                data-testid={dataTest}
            />
        </Text>
    );
};
