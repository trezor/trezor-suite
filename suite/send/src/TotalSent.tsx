import { type PropsWithChildren, type ReactNode } from 'react';

import { FormattedCryptoAmount } from '@suite/amount';
import { Translation } from '@suite/intl';
import { convertAmountSubunitsToUnits, formatNetworkAmount } from '@suite-common/wallet-utils';
import { Card, Column, InfoItem, Skeleton } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { TotalSentFeeContent, type TotalSentTransaction } from './TotalSentFeeContent';

type ChildOrSkeletonProps = PropsWithChildren<{ isLoading?: boolean }>;

const ChildOrSkeleton = ({ children, isLoading }: ChildOrSkeletonProps) =>
    isLoading ? <Skeleton animate={true} /> : children;

const getFeeLabelId = (isFeeOnly: boolean, isRentIncluded: boolean) => {
    if (isFeeOnly) return 'FEE';
    if (isRentIncluded) return 'INCLUDING_FEE_AND_RENT';

    return 'INCLUDING_FEE';
};

export type TotalSentProps = PropsWithChildren<{
    symbol: NetworkSymbol;
    /** `undefined` while nothing is composed or the composition failed. */
    transaction: TotalSentTransaction | undefined;
    isLoading: boolean;
    /** The total is in the token, so the fee isn't included in it. */
    isTokenTransfer?: boolean;
    isRentIncluded?: boolean;
    /** Shown above the total, e.g. the Cardano tokens sent alongside ADA. */
    totalSentExtra?: ReactNode;
    /** Replaces the default fee breakdown, e.g. the Tron energy and bandwidth. */
    feeContent?: ReactNode;
}>;

export const TotalSent = ({
    symbol,
    transaction,
    isLoading,
    isTokenTransfer = false,
    isRentIncluded = false,
    totalSentExtra,
    feeContent,
    children,
}: TotalSentProps) => {
    const tokenInfo = transaction?.token;
    const isZeroValueTx = transaction?.totalSpent === '0' && !tokenInfo;

    return (
        <Card height="min-content" type="sunken">
            <Column gap={4} margin={{ bottom: 24 }}>
                {!isZeroValueTx && (
                    <InfoItem
                        label={<Translation id="TOTAL_SENT" />}
                        direction="row"
                        verticalAlignment="start"
                        intent="neutral"
                        priority="primary"
                        typographyStyle="body-md"
                    >
                        <ChildOrSkeleton isLoading={isLoading}>
                            <Column alignItems="flex-end">
                                {totalSentExtra}
                                {transaction && (
                                    <FormattedCryptoAmount
                                        disableHiddenPlaceholder
                                        value={
                                            tokenInfo
                                                ? convertAmountSubunitsToUnits(
                                                      transaction.totalSpent,
                                                      tokenInfo.decimals,
                                                  )
                                                : formatNetworkAmount(
                                                      transaction.totalSpent,
                                                      symbol,
                                                  )
                                        }
                                        networkSymbol={symbol}
                                        contractAddress={tokenInfo?.contract}
                                        data-testid="@wallet/send/total-sent"
                                    />
                                )}
                            </Column>
                        </ChildOrSkeleton>
                    </InfoItem>
                )}

                <InfoItem
                    label={
                        <Translation
                            id={getFeeLabelId(isTokenTransfer || isZeroValueTx, isRentIncluded)}
                        />
                    }
                    direction="row"
                    verticalAlignment="start"
                >
                    <ChildOrSkeleton isLoading={isLoading}>
                        {transaction &&
                            (feeContent ?? (
                                <TotalSentFeeContent
                                    transaction={transaction}
                                    networkSymbol={symbol}
                                />
                            ))}
                    </ChildOrSkeleton>
                </InfoItem>
            </Column>
            {children}
        </Card>
    );
};
