import { useState } from 'react';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type YieldAccountRewards } from '@suite-common/earn-stablecoin-api';
import { useFormatters } from '@suite-common/formatters';
import { selectVisibleDeviceAccounts } from '@suite-common/wallet-core';
import { Button, Column, Row, Skeleton, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useMessageSystemYield } from '#src/hooks/suite/useMessageSystemYield';
import { useSelector } from '#src/hooks/suite/useSelector';

import { useMerklRewards } from '../../yield/claim/hooks/useMerklRewards';
import { useReportYieldNavigation } from '../../yield/hooks/useReportYieldNavigation';
import { EarnYieldClaimSelectAccountModal } from '../yield/EarnYieldClaimSelectAccountModal';

export const EarnOverviewClaim = () => {
    const { dispatch } = useServices(injectDispatch);
    const { BaseCurrencyAmountFormatter } = useFormatters();
    const reportYieldNavigation = useReportYieldNavigation();
    const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
    const visibleAccounts = useSelector(selectVisibleDeviceAccounts);
    const claimMessageSystem = useMessageSystemYield('claim');
    const { merklRewardsQuery, missingRateTickersQuery } = useMerklRewards(visibleAccounts);
    const { accountsRewards, totalRewardsToClaim } = merklRewardsQuery.data;
    const hasRewards = accountsRewards.length > 0;

    const openClaimModal = () => {
        reportYieldNavigation({
            action: 'continue',
            from: 'earn-dashboard',
            to: 'claim-select-account-modal',
        });
        setIsClaimModalOpen(true);
    };

    const selectAccount = ({ account }: YieldAccountRewards) => {
        setIsClaimModalOpen(false);
        dispatch(
            gotoThunk({
                routeName: 'earn-yield-claim',
                params: {
                    symbol: account.symbol,
                    accountIndex: account.index,
                    accountType: account.accountType,
                },
            }),
        );
    };

    return (
        <Row justifyContent="space-between" alignItems="center" gap={16}>
            <Column gap={4} alignItems="flex-start">
                <Text typographyStyle="body-md" intent="neutral" priority="secondary">
                    <Translation id="TR_EARN_CLAIM_REWARDS_LABEL" />
                </Text>
                {merklRewardsQuery.isLoading || missingRateTickersQuery.isLoading ? (
                    <Skeleton width={80} height={24} animate />
                ) : (
                    <HiddenPlaceholder>
                        <Text typographyStyle="headline-sm">
                            {hasRewards && '≈ '}
                            {BaseCurrencyAmountFormatter.format(totalRewardsToClaim.value)}
                        </Text>
                    </HiddenPlaceholder>
                )}
            </Column>
            {hasRewards && (
                <Tooltip
                    isActive={claimMessageSystem.isDisabled}
                    content={claimMessageSystem.content}
                >
                    <Button
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        isDisabled={claimMessageSystem.isDisabled || !merklRewardsQuery.isSuccess}
                        onClick={openClaimModal}
                    >
                        <Translation id="TR_EARN_CLAIM_REWARDS" />
                    </Button>
                </Tooltip>
            )}
            {isClaimModalOpen && (
                <EarnYieldClaimSelectAccountModal
                    accountsRewards={accountsRewards}
                    onSelect={selectAccount}
                    onClose={() => setIsClaimModalOpen(false)}
                />
            )}
        </Row>
    );
};
