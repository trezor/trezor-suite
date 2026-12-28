import { type ReactNode } from 'react';

import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type SignOperator } from '@suite-common/suite-types';
import { toTokenAddress } from '@suite-common/tokens';
import {
    type TransactionDisplayAmountLine,
    type TransactionDisplayAmountSign,
} from '@suite-common/wallet-core';
import { Card, Column, Text } from '@trezor/components';

const SIGN_OPERATORS: Record<TransactionDisplayAmountSign, SignOperator | undefined> = {
    positive: 'positive',
    negative: 'negative',
    neutral: undefined,
};

type TransactionAmountBoxProps = {
    line: TransactionDisplayAmountLine;
    /** Names the amount when there is more than one, e.g. "You paid". */
    label?: ReactNode;
    /** A line under the amount in place of the fiat value. */
    note?: ReactNode;
};

/** One amount of a transaction, exact, with its fiat value under it. */
export const TransactionAmountBox = ({ line, label, note }: TransactionAmountBoxProps) => {
    const { asset, amount, sign, isUnlimited, isStruckThrough } = line;
    const tokenAddress =
        asset.contractAddress === undefined ? undefined : toTokenAddress(asset.contractAddress);

    return (
        <Card paddingType="small" data-testid="@north-star/transaction/amount">
            <Column gap={2} alignItems="flex-start">
                {label !== undefined && (
                    <Text typographyStyle="body-xs" color="contentSecondary">
                        {label}
                    </Text>
                )}
                <Text
                    as="div"
                    typographyStyle="headline-sm"
                    overflowWrap="anywhere"
                    color={isStruckThrough ? 'contentTertiary' : undefined}
                >
                    {isUnlimited ? (
                        <>
                            <Translation id="TR_APPROVE_AMOUNT_UNLIMITED" />{' '}
                            <AssetSymbol
                                networkSymbol={asset.networkSymbol}
                                contractAddress={tokenAddress}
                                isTruncated
                            />
                        </>
                    ) : (
                        <FormattedCryptoAmount
                            value={amount}
                            networkSymbol={asset.networkSymbol}
                            contractAddress={asset.contractAddress}
                            signValue={SIGN_OPERATORS[sign]}
                        />
                    )}
                </Text>
                <Text as="div" typographyStyle="body-sm" color="contentSecondary">
                    {note ??
                        (amount !== undefined && !isUnlimited && (
                            <BaseCurrencyValue
                                amount={amount}
                                symbol={asset.networkSymbol}
                                tokenAddress={tokenAddress}
                            />
                        ))}
                </Text>
            </Column>
        </Card>
    );
};
