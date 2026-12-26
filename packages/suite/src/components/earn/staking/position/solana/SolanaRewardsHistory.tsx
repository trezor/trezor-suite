import { type ReactElement, useEffect, useRef } from 'react';

import { BaseCurrencyValue, FormattedCryptoAmount } from '@suite/amount';
import { FormattedDate, Translation } from '@suite/intl';
import { selectLanguage } from '@suite/settings';
import { Pagination } from '@suite/wallet';
import { useSolanaRewardsHistory } from '@suite-common/earn-staking-api';
import { formatNetworkAmount, isTestnet } from '@suite-common/wallet-utils';
import { Banner, Card, Column, Grid, IconCircle, Row, Text } from '@trezor/components';
import { PiggyBankIcon } from '@trezor/icons';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';
import { TransactionTargetLayout } from '#src/components/wallet/TransactionItem/TransactionTargetLayout';
import { usePagination } from '#src/hooks/general/usePagination';
import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';
import SkeletonTransactionItem from '#src/views/wallet/transactions/TransactionList/SkeletonTransactionItem';

import { useStakingPositionDetail } from '../useStakingPositionDetail';
import { SolanaRewardsHistoryEmpty } from './SolanaRewardsHistoryEmpty';
import { SolanaRewardsHistoryError } from './SolanaRewardsHistoryError';
import { SolanaRewardsWarning } from './SolanaRewardsWarning';
import { SOLANA_REWARDS_PAGE_SIZE } from './constants';

const TEST_ID = '@staking/rewards-item';
const INITIAL_PAGE = 1;

type SolanaRewardsHistoryProps = {
    actions?: ReactElement;
};

export const SolanaRewardsHistory = ({ actions }: SolanaRewardsHistoryProps) => {
    const locale = useSelector(selectLanguage);
    const { account } = useStakingPositionDetail();

    const sectionRef = useRef<HTMLDivElement>(null);
    const { isBelowTablet } = useLayoutSize();

    const pagination = usePagination({
        pageSize: SOLANA_REWARDS_PAGE_SIZE,
        initialPage: INITIAL_PAGE,
    });
    const rewardsQueryResult = useSolanaRewardsHistory(account, {
        limit: pagination.pageSize,
        offset: pagination.offset,
    });

    const { setTotalCount } = pagination;
    const rewardsTotalCount = rewardsQueryResult.data?.totalCount;

    useEffect(() => {
        if (rewardsTotalCount !== undefined) {
            setTotalCount(rewardsTotalCount);
        }
    }, [rewardsTotalCount, setTotalCount]);

    const onPageSelected = (page: number) => {
        pagination.changePage(page);
        sectionRef.current?.scrollIntoView();
    };

    const hasNoRewards = isTestnet(account.symbol) || rewardsQueryResult.data?.rewards.length === 0;

    // A failed refetch keeps the page already shown; only a failed first request has nothing to show.
    const hasFailedToLoad = rewardsQueryResult.isError && rewardsQueryResult.data === undefined;
    const hasFailedToRefresh = rewardsQueryResult.isError && !hasFailedToLoad;
    const isListShown = !hasNoRewards && !hasFailedToLoad;

    return (
        <DashboardSection
            ref={sectionRef}
            heading={<Translation id="TR_REWARDS" />}
            actions={actions}
            data-testid="@wallet/accounts/rewards-list"
        >
            <Column gap={32}>
                <SolanaRewardsWarning />

                {hasFailedToRefresh && (
                    <Banner
                        icon
                        intent="warning"
                        title={<Translation id="TR_EARN_REWARDS_FAILED_TO_REFRESH" />}
                        rightContent={
                            <Banner.Button onClick={() => rewardsQueryResult.refetch()}>
                                <Translation id="TR_RETRY" />
                            </Banner.Button>
                        }
                    />
                )}

                {hasNoRewards && <SolanaRewardsHistoryEmpty />}

                {hasFailedToLoad && (
                    <SolanaRewardsHistoryError onRetry={() => rewardsQueryResult.refetch()} />
                )}

                {isListShown &&
                    (rewardsQueryResult.isLoading || rewardsQueryResult.data === undefined ? (
                        <Column gap={16}>
                            <SkeletonTransactionItem />
                            <SkeletonTransactionItem />
                            <SkeletonTransactionItem />
                        </Column>
                    ) : (
                        <Column gap={40}>
                            {rewardsQueryResult.data.rewards.map(reward => (
                                <Column gap={10} key={reward.epoch} data-testid={TEST_ID}>
                                    <Text
                                        typographyStyle="body-sm-strong"
                                        intent="neutral"
                                        priority="secondary"
                                        data-testid={`${TEST_ID}/date`}
                                    >
                                        <FormattedDate
                                            value={reward.time}
                                            day="numeric"
                                            month="long"
                                            year="numeric"
                                        />
                                    </Text>

                                    <Card paddingType="none">
                                        <Row gap={32} padding={{ vertical: 16, horizontal: 24 }}>
                                            <IconCircle
                                                icon={PiggyBankIcon}
                                                intent="neutral"
                                                size={40}
                                            />
                                            <Column flex="1" gap={4}>
                                                <Text typographyStyle="body-md">
                                                    <Translation id="TR_REWARD" />
                                                </Text>
                                                <Grid
                                                    columns={
                                                        isBelowTablet
                                                            ? '1fr max-content'
                                                            : '1fr max-content minmax(110px, max-content)'
                                                    }
                                                    rowGap={6}
                                                    columnGap={24}
                                                    flex="1"
                                                >
                                                    <TransactionTargetLayout
                                                        addressLabel={
                                                            <span data-testid={`${TEST_ID}/epoch`}>
                                                                <Translation
                                                                    id="TR_STAKE_REWARDS_BADGE"
                                                                    values={{ count: reward.epoch }}
                                                                />
                                                            </span>
                                                        }
                                                        amount={
                                                            reward.amount && (
                                                                <FormattedCryptoAmount
                                                                    value={formatNetworkAmount(
                                                                        reward.amount,
                                                                        account.symbol,
                                                                    )}
                                                                    networkSymbol={account.symbol}
                                                                    data-testid={`${TEST_ID}/crypto-amount`}
                                                                />
                                                            )
                                                        }
                                                        fiatAmount={
                                                            reward.amount && (
                                                                <BaseCurrencyValue
                                                                    amount={formatNetworkAmount(
                                                                        reward.amount,
                                                                        account.symbol,
                                                                    )}
                                                                    symbol={account.symbol}
                                                                    data-testid={`${TEST_ID}/fiat-amount`}
                                                                />
                                                            )
                                                        }
                                                    />
                                                </Grid>
                                            </Column>
                                        </Row>
                                    </Card>
                                </Column>
                            ))}
                        </Column>
                    ))}

                {isListShown && pagination.showPagination && !rewardsQueryResult.isLoading && (
                    <Pagination
                        locale={locale}
                        hasPages={true}
                        currentPage={pagination.page}
                        isLastPage={pagination.isLastPage}
                        perPage={pagination.pageSize}
                        totalItems={pagination.totalCount}
                        onPageSelected={onPageSelected}
                        explicitNavigation
                    />
                )}
            </Column>
        </DashboardSection>
    );
};
