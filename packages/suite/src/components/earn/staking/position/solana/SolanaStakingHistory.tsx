import { useState } from 'react';

import { Translation } from '@suite/intl';
import {
    selectHasAccountNeverStaked,
    selectStakingPositionTransactions,
} from '@suite-common/earn-staking';
import { useSolanaRewardsHistory } from '@suite-common/earn-staking-api';
import { isTestnet } from '@suite-common/wallet-utils';
import { SubTabs } from '@trezor/components';
import { exhaustive } from '@trezor/type-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { StakingPositionDetailTransactions } from '../StakingPositionDetailTransactions';
import { useStakingPositionDetail } from '../useStakingPositionDetail';
import { SolanaRewardsHistory } from './SolanaRewardsHistory';
import { SOLANA_REWARDS_PAGE_SIZE } from './constants';

type SolanaStakingHistoryTab = 'rewards' | 'transactions';

const TEST_ID = '@earn/staking-position/solana-history';

// The rewards of a Solana account come from the staking API and its staking transactions from the
// account, so the page offers both behind one switch. Rewards are told to an account with stake,
// or with rewards earned before it left; one that never staked sees its transactions alone. Suite
// reads the rewards history of mainnet only, so a testnet account sees its transactions alone too.
export const SolanaStakingHistory = () => {
    const { account, descriptor, position } = useStakingPositionDetail();
    const [selectedTab, setSelectedTab] = useState<SolanaStakingHistoryTab>('rewards');

    const hasNeverStaked = useSelector(state => selectHasAccountNeverStaked(state, account.key));

    // The first page, which the rewards history reads too, so both read one cached request.
    const rewardsQueryResult = useSolanaRewardsHistory(account, {
        limit: SOLANA_REWARDS_PAGE_SIZE,
        offset: 0,
        enabled: !hasNeverStaked,
    });
    const hasRewards = rewardsQueryResult.isSuccess && rewardsQueryResult.data.rewards.length > 0;

    const stakingTransactions = useSelector(state =>
        selectStakingPositionTransactions(state, account.key, descriptor.id),
    );
    const hasTransactions = stakingTransactions.length > 0;

    // A failed request cannot tell whether an account that left earned rewards. One with staking
    // transactions keeps the section, so its error offers a retry.
    const hasRewardsFailed = rewardsQueryResult.isError && rewardsQueryResult.data === undefined;

    const isRewardsShown =
        !isTestnet(account.symbol) &&
        (position !== null || hasRewards || (hasRewardsFailed && hasTransactions));

    if (!isRewardsShown && !hasTransactions) {
        return null;
    }

    const activeTab: SolanaStakingHistoryTab = isRewardsShown ? selectedTab : 'transactions';

    const tabs =
        isRewardsShown && hasTransactions ? (
            <SubTabs activeItemId={activeTab} size="small">
                <SubTabs.Item
                    id="rewards"
                    onClick={() => setSelectedTab('rewards')}
                    data-testid={`${TEST_ID}/tab/rewards`}
                >
                    <Translation id="TR_EARN_STAKING_DETAIL_SOLANA_HISTORY_REWARDS" />
                </SubTabs.Item>

                <SubTabs.Item
                    id="transactions"
                    onClick={() => setSelectedTab('transactions')}
                    data-testid={`${TEST_ID}/tab/transactions`}
                >
                    <Translation id="TR_EARN_STAKING_DETAIL_SOLANA_HISTORY_TRANSACTIONS" />
                </SubTabs.Item>
            </SubTabs>
        ) : undefined;

    switch (activeTab) {
        case 'rewards':
            return <SolanaRewardsHistory actions={tabs} />;
        case 'transactions':
            return <StakingPositionDetailTransactions actions={tabs} />;
        default:
            return exhaustive(activeTab);
    }
};
