import { useState } from 'react';

import { gotoThunk } from '@suite/router';
import { type YieldAccountRewards } from '@suite-common/earn-stablecoin-api';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useMessageSystemYield } from '#src/hooks/suite/useMessageSystemYield';

import { EarnYieldClaimRewardsBanner } from './EarnYieldClaimRewardsBanner';
import { EarnYieldClaimSelectAccountModal } from './EarnYieldClaimSelectAccountModal';
import { type useMerklRewards } from '../../yield/claim/hooks/useMerklRewards';

type EarnYieldClaimRewardsProps = {
    rewards: ReturnType<typeof useMerklRewards>['merklRewardsQuery'];
    isFiatRateLoading: boolean;
};

export const EarnYieldClaimRewards = ({
    rewards,
    isFiatRateLoading,
}: EarnYieldClaimRewardsProps) => {
    const { dispatch } = useServices(injectDispatch);
    const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
    const claimMessageSystem = useMessageSystemYield('claim');
    const { accountsRewards } = rewards.data;
    const isClaimDisabled =
        claimMessageSystem.isDisabled || !rewards.isSuccess || accountsRewards.length === 0;

    const handleClaimableAccountSelect = ({ account }: YieldAccountRewards) => {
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
        setIsClaimModalOpen(false);
    };

    return (
        <>
            <EarnYieldClaimRewardsBanner
                rewards={rewards}
                isFiatRateLoading={isFiatRateLoading}
                isClaimDisabled={isClaimDisabled}
                claimDisabledTooltip={
                    claimMessageSystem.isDisabled ? claimMessageSystem.content : undefined
                }
                onClaim={() => setIsClaimModalOpen(true)}
            />
            {isClaimModalOpen && (
                <EarnYieldClaimSelectAccountModal
                    accountsRewards={accountsRewards}
                    onSelect={handleClaimableAccountSelect}
                    onClose={() => setIsClaimModalOpen(false)}
                />
            )}
        </>
    );
};
