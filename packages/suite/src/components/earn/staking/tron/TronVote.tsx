import { Translation } from '@suite/intl';
import { type Account } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { TronStakeContext } from './TronStakeContext';
import { TronStakeComplete } from './complete/TronStakeComplete';
import { TronStakeSummaryCard } from './complete/TronStakeSummaryCard';
import { TronVoteSummaryCard } from './complete/TronVoteSummaryCard';
import { useTronStakeFlow } from './hooks/useTronStakeFlow';
import { TronRestrictedVoteStatus } from './vote/TronRestrictedVoteStatus';
import { TronVoteForm } from './vote/TronVoteForm';

interface TronVoteProps {
    account: Account;
}

export const TronVote = ({ account }: TronVoteProps) => {
    const context = useTronStakeFlow({ account, flow: 'vote' });
    const { step, isRegionRestricted } = context.actions;

    return (
        <TronStakeContext.Provider value={context}>
            <Column alignItems="center">
                <Column gap={24} width="100%" maxWidth={500}>
                    {step === 'complete' && (
                        <TronStakeComplete
                            account={account}
                            flow="vote"
                            productId={context.actions.productId}
                            heading={<Translation id="TR_EARN_TRON_VOTE_COMPLETE" />}
                            description={
                                <Translation id="TR_EARN_TRON_VOTE_COMPLETE_DESCRIPTION" />
                            }
                        >
                            {isRegionRestricted ? (
                                <TronStakeSummaryCard />
                            ) : (
                                <TronVoteSummaryCard />
                            )}
                        </TronStakeComplete>
                    )}
                    {step === 'vote' &&
                        (isRegionRestricted ? <TronRestrictedVoteStatus /> : <TronVoteForm />)}
                </Column>
            </Column>
        </TronStakeContext.Provider>
    );
};
