import { selectRouteName } from '@suite/router';
import {
    selectIsStakingAccountActive,
    selectIsStakingOperationPending,
    selectStakingAccountNotice,
} from '@suite-common/earn-staking';
import { Feature, selectIsFeatureEnabled } from '@suite-common/message-system';
import { type Account } from '@suite-common/wallet-types';

import { useSelector } from '#src/hooks/suite/useSelector';

import { NewProviderCard } from '../StakingDashboard/components/NewProviderCard';

interface CardanoNewProviderCardProps {
    account: Account;
}

export function CardanoNewProviderCard({ account }: CardanoNewProviderCardProps) {
    const routeName = useSelector(selectRouteName);

    const isStakingRoute = routeName?.includes('staking');

    const hasPendingOperation = useSelector(state =>
        selectIsStakingOperationPending(state, account.key),
    );

    const notice = useSelector(state => selectStakingAccountNotice(state, account.key));

    const isProviderPromotionEnabled = useSelector(state =>
        selectIsFeatureEnabled(state, Feature.banners.staking.ada.newProvider, true),
    );

    const isStakingActive = useSelector(state => selectIsStakingAccountActive(state, account.key));
    const isCardanoNetworkType = account?.networkType === 'cardano';

    const canPromoteProvider =
        isProviderPromotionEnabled &&
        (notice?.kind === 'outdated-provider' ||
            (notice?.kind === 'external-provider' && isStakingRoute));

    if (
        (notice?.kind !== 'no-stake-pool' && !canPromoteProvider) ||
        hasPendingOperation ||
        !isCardanoNetworkType ||
        !isStakingActive
    ) {
        return null;
    }

    return <NewProviderCard account={account} />;
}
