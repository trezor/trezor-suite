import { useState } from 'react';

import { FormattedCryptoAmount } from '@suite/amount';
import { AssetSymbol } from '@suite/assets';
import { Translation, useTranslation } from '@suite/intl';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import {
    LIDO_MAX_CLAIM_REQUESTS_PER_TRANSACTION,
    type YieldFlowDisplayToken,
    buildLidoClaimWithdrawalsTransaction,
    getLidoClaimableAmount,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import {
    Banner,
    Box,
    Button,
    Card,
    Column,
    Divider,
    Row,
    Table,
    Text,
    Tooltip,
} from '@trezor/components';
import { Calldata } from '@trezor/network-ethereum-suite-common';
import { BigNumber } from '@trezor/utils';

import { useStakingOperationSwitch } from '#src/hooks/earn/useStakingOperationSwitch';

import { LidoFlowComplete } from './LidoFlowComplete';
import { LidoWithdrawalRequestRow } from './LidoWithdrawalRequestRow';
import { useLidoStaking } from './useLidoStaking';
import { useLidoTransaction } from './useLidoTransaction';
import { useLidoWithdrawalRequests } from './useLidoWithdrawalRequests';
import { YieldPendingTransaction } from '../../yield/common/YieldPendingTransaction';

type LidoClaimProps = {
    account: Account;
};

export const LidoClaim = ({ account }: LidoClaimProps) => {
    const { deployment, productId } = useLidoStaking(account);
    const claimSwitch = useStakingOperationSwitch(productId, 'withdraw');
    const {
        claimableRequests,
        isUnknown: areWithdrawalsUnread,
        isError: hasWithdrawalsError,
        refetch: refetchWithdrawals,
    } = useLidoWithdrawalRequests(account);
    const transaction = useLidoTransaction({ account, kind: 'claim' });
    const { translationString } = useTranslation();
    // Query data can still contain the previous batch while the confirmed claim is being refreshed.
    const [claimedIds, setClaimedIds] = useState<ReadonlySet<string>>(() => new Set());

    const { decimals } = getNetwork(account.symbol);
    const nativeToken: YieldFlowDisplayToken = {
        networkSymbol: account.symbol,
        symbol: getNetworkDisplaySymbol(account.symbol),
        decimals,
    };
    const displaySymbol = <AssetSymbol networkSymbol={account.symbol} />;

    if (deployment === null) {
        return (
            <Banner intent="warning" description={<Translation id="TR_EARN_LIDO_UNAVAILABLE" />} />
        );
    }

    const confirmedClaim = transaction.isConfirmed
        ? Calldata.evm.lido.claimWithdrawals.decode(transaction.transaction?.ethereumSpecific?.data)
        : null;
    const settledIds = new Set([
        ...claimedIds,
        ...(confirmedClaim?.requestIds.map(id => id.toString()) ?? []),
    ]);
    const unclaimedRequests = claimableRequests.filter(({ id }) => !settledIds.has(id));

    if (transaction.isConfirmed) {
        return (
            <LidoFlowComplete
                account={account}
                kind="claim"
                heading={<Translation id="TR_EARN_LIDO_CLAIM_COMPLETE" />}
                nextAction={
                    confirmedClaim && unclaimedRequests.length > 0 ? (
                        <Button
                            onClick={() => {
                                setClaimedIds(settledIds);
                                transaction.resetBroadcast();
                            }}
                            data-testid="@staking/lido-claim/next-batch"
                        >
                            <Translation id="TR_EARN_LIDO_CLAIM_NEXT_BATCH" />
                        </Button>
                    ) : undefined
                }
                description={
                    <Translation
                        id="TR_EARN_LIDO_CLAIM_COMPLETE_DESCRIPTION"
                        values={{ displaySymbol }}
                    />
                }
            />
        );
    }

    const batch = unclaimedRequests.slice(0, LIDO_MAX_CLAIM_REQUESTS_PER_TRANSACTION);
    const remainingCount = unclaimedRequests.length - batch.length;
    const claimableAmount = new BigNumber(getLidoClaimableAmount(batch))
        .shiftedBy(-decimals)
        .toFixed();
    const hasClaimableRequests = batch.length > 0;
    const hasScrollableNftList = batch.length > 4;
    const hasPendingTransaction = transaction.pendingTxid !== null;
    const withdrawalNftsTitle = translationString('TR_EARN_LIDO_CLAIM_NFTS_TITLE');

    const handleClaim = () => {
        if (claimSwitch.isDisabled) {
            return;
        }

        const claimTransaction = buildLidoClaimWithdrawalsTransaction({
            deployment,
            requestIds: batch.map(({ id }) => id),
            hints: batch.map(({ hint }) => hint),
        });

        if (claimTransaction === null) {
            return;
        }

        return transaction.submit({
            transaction: claimTransaction,
            amount: claimableAmount,
            token: nativeToken,
        });
    };

    return (
        <Column gap={16}>
            <Column gap={8}>
                <Text typographyStyle="headline-md" data-testid="@staking/lido-claim/title">
                    <Translation id="TR_EARN_LIDO_CLAIM_TITLE" values={{ displaySymbol }} />
                </Text>
                <Text intent="neutral" priority="secondary">
                    <Translation
                        id="TR_EARN_LIDO_CLAIM_NFTS_DESCRIPTION"
                        values={{ displaySymbol }}
                    />
                </Text>
            </Column>

            {hasWithdrawalsError && (
                <Banner
                    intent="warning"
                    data-testid="@staking/lido-claim/withdrawals-unknown"
                    description={<Translation id="TR_EARN_LIDO_WITHDRAWALS_UNKNOWN" />}
                    rightContent={
                        <Banner.Button onClick={refetchWithdrawals}>
                            <Translation id="TR_TRY_AGAIN" />
                        </Banner.Button>
                    }
                />
            )}

            {hasClaimableRequests && !hasPendingTransaction && (
                <Box
                    as="section"
                    aria-label={withdrawalNftsTitle}
                    borderRadius={16}
                    maxHeight={hasScrollableNftList ? 280 : undefined}
                    overflow="auto"
                    tabIndex={hasScrollableNftList ? 0 : undefined}
                    data-testid="@staking/lido-claim/withdrawal-nfts"
                >
                    <Card paddingType="none">
                        <Box padding={{ horizontal: 20, vertical: 16 }}>
                            <Text typographyStyle="body-sm-strong">{withdrawalNftsTitle}</Text>
                        </Box>
                        <Divider margin={0} />
                        <Table typographyStyle="body-sm">
                            <Table.Body>
                                {batch.map(({ id, claimableAmount: amount }) => (
                                    <LidoWithdrawalRequestRow
                                        key={id}
                                        id={id}
                                        amount={new BigNumber(amount)
                                            .shiftedBy(-decimals)
                                            .toFixed()}
                                        symbol={account.symbol}
                                    />
                                ))}
                            </Table.Body>
                        </Table>
                    </Card>
                </Box>
            )}

            {(hasPendingTransaction || !areWithdrawalsUnread) && (
                <Card type="contrast" paddingType="small">
                    <Row justifyContent="space-between" alignItems="center" gap={8}>
                        <Text typographyStyle="body-md">
                            <Translation id="TR_EARN_LIDO_CLAIM_AMOUNT" />
                        </Text>
                        <Text typographyStyle="body-md" data-testid="@staking/lido-claim/amount">
                            <FormattedCryptoAmount
                                value={transaction.broadcast?.amount || claimableAmount}
                                networkSymbol={account.symbol}
                            />
                        </Text>
                    </Row>
                </Card>
            )}

            {remainingCount > 0 && !hasPendingTransaction && (
                <Banner
                    intent="info"
                    description={
                        <Translation
                            id="TR_EARN_LIDO_CLAIM_BATCH_DESCRIPTION"
                            values={{ count: batch.length, remainingCount }}
                        />
                    }
                />
            )}

            {transaction.errorId !== null && (
                <Banner intent="warning" description={<Translation id={transaction.errorId} />} />
            )}

            <Tooltip content={claimSwitch.message}>
                <Button
                    size="large"
                    width="100%"
                    onClick={handleClaim}
                    isLoading={transaction.isSubmitting}
                    isDisabled={
                        !hasClaimableRequests ||
                        hasPendingTransaction ||
                        hasWithdrawalsError ||
                        claimSwitch.isDisabled
                    }
                    data-testid="@staking/lido-claim/submit-button"
                >
                    <Translation id="TR_EARN_LIDO_CLAIM_SUBMIT" values={{ displaySymbol }} />
                </Button>
            </Tooltip>

            {transaction.pendingTxid !== null && (
                <YieldPendingTransaction
                    pendingTransaction={{
                        type: 'claim',
                        txid: transaction.pendingTxid,
                        amount: transaction.broadcast?.amount ?? '',
                    }}
                    onTxClick={transaction.openTxDetail}
                />
            )}
        </Column>
    );
};
