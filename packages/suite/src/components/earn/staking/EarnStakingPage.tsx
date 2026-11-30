import type { ComponentType } from 'react';
import { useSelector } from 'react-redux';

import { ContextMessage } from '@suite/message-system';
import { Context } from '@suite-common/message-system';
import type { StakingNetworkSymbol } from '@suite-common/wallet-config';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';
import type { Account } from '@suite-common/wallet-types';
import { Box, Column, Skeleton } from '@trezor/components';

import { AccountNotExists } from '#src/components/wallet/WalletLayout/AccountException/AccountNotExists';
import { useLayout } from '#src/hooks/suite/useLayout';

import { useStakingRouteAccount } from '../utils/useStakingRouteAccount';

type EarnStakingPageProps = {
    header: ComponentType<{ account?: Account }>;
    content: ComponentType<{ account: Account }>;
    stakingNoticeNetwork?: StakingNetworkSymbol;
};

export const EarnStakingPage = ({
    header: Header,
    content: Content,
    stakingNoticeNetwork,
}: EarnStakingPageProps) => {
    const account = useStakingRouteAccount();
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);

    useLayout('Earn', <Header account={account} />);

    if (!account) {
        return isDiscoveryRunning ? (
            <Skeleton width="100%" height={300} borderRadius={12} animate />
        ) : (
            <AccountNotExists />
        );
    }

    const content = <Content key={account.key} account={account} />;
    if (!stakingNoticeNetwork) return content;

    return (
        <Column gap={40} alignItems="stretch">
            <ContextMessage context={Context.getStaking(stakingNoticeNetwork)} />
            <Box>{content}</Box>
        </Column>
    );
};
