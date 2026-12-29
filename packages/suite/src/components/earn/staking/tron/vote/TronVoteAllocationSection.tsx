import { useState } from 'react';
import { useWatch } from 'react-hook-form';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { getTotalVotes } from '@suite-common/wallet-core';
import { Banner, Button, Card, Column, Row } from '@trezor/components';

import { DiscreetTranslation } from '#src/components/suite/DiscreetTranslation';

import { TronReassignVotesModal } from './TronReassignVotesModal';
import { TronSelectRepresentativesModal } from './TronSelectRepresentativesModal';
import { TronVoteAllocationTable } from './TronVoteAllocationTable';
import { useTronStakeContext } from '../TronStakeContext';
import { type TronVoteFormAllocation } from '../hooks/useTronStakeForm';
import {
    applyRepresentativeSelection,
    applyVoteReassignment,
    getRemainingVotes,
} from '../utils/voteUtils';

export const TronVoteAllocationSection = () => {
    const { account, form, representatives, actions } = useTronStakeContext();
    const { control, setValue } = form.methods;

    const [selectModalShownAddresses, setSelectModalShownAddresses] = useState<string[] | null>(
        null,
    );
    const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);

    const allocations = useWatch({ control, name: 'voteAllocations' });

    const isDisabled = !!actions.pendingTxid || actions.isSubmitting;
    const isSelectionDisabled = isDisabled || representatives.isLoading;
    const totalVotes = getTotalVotes(account);
    const remainingVotes = getRemainingVotes({ totalVotes, allocations });
    const hasAllocations = allocations.length > 0;

    const updateAllocations = (nextAllocations: TronVoteFormAllocation[]) => {
        form.markVoteAllocationsEdited();
        setValue('voteAllocations', nextAllocations, { shouldDirty: true, shouldValidate: true });
    };

    const openSelectModal = () => {
        setSelectModalShownAddresses(allocations.map(({ address }) => address));
    };

    const closeSelectModal = () => {
        setSelectModalShownAddresses(null);
    };

    const handleSelectConfirm = (selectedAddresses: string[]) => {
        updateAllocations(
            applyRepresentativeSelection({
                allocations,
                shownAddresses: selectModalShownAddresses ?? [],
                selectedAddresses,
                totalVotes,
            }),
        );
        closeSelectModal();
    };

    const handleReassignConfirm = (reassignedAllocations: TronVoteFormAllocation[]) => {
        updateAllocations(applyVoteReassignment({ allocations, reassignedAllocations }));
        setIsReassignModalOpen(false);
    };

    return (
        <Column gap={16} alignItems="stretch">
            {hasAllocations ? (
                <>
                    <Card paddingType="none">
                        <TronVoteAllocationTable
                            allocations={allocations}
                            representatives={representatives.data}
                            onEditVotes={
                                isDisabled ? undefined : () => setIsReassignModalOpen(true)
                            }
                        />
                    </Card>

                    <Row justifyContent="center">
                        <Button
                            intent="neutral"
                            priority="secondary"
                            size="medium"
                            onClick={openSelectModal}
                            isDisabled={isSelectionDisabled}
                            data-testid="@staking/tron-vote/change-representatives-button"
                        >
                            <Translation id="TR_EARN_STAKING_TRX_CHANGE_REPRESENTATIVES" />
                        </Button>
                    </Row>

                    {remainingVotes > 0 && (
                        <Banner
                            intent="info"
                            icon
                            data-testid="@staking/tron-vote/votes-to-allocate-banner"
                            description={
                                <DiscreetTranslation
                                    id="TR_EARN_STAKING_TRX_VOTES_LEFT_BADGE"
                                    values={{ count: remainingVotes }}
                                />
                            }
                        />
                    )}

                    {remainingVotes < 0 && (
                        <Banner
                            intent="warning"
                            data-testid="@staking/tron-vote/votes-exceed-banner"
                            description={
                                <Translation
                                    id="TR_EARN_STAKING_TRX_VOTES_EXCEED_TOTAL"
                                    values={{ total: <HiddenPlaceholder value={totalVotes} /> }}
                                />
                            }
                        />
                    )}
                </>
            ) : (
                <Button
                    size="large"
                    width="100%"
                    onClick={openSelectModal}
                    isDisabled={isSelectionDisabled}
                    data-testid="@staking/tron-vote/select-representatives-button"
                >
                    <Translation id="TR_EARN_STAKING_TRX_SELECT_REPRESENTATIVES" />
                </Button>
            )}

            {selectModalShownAddresses !== null && (
                <TronSelectRepresentativesModal
                    symbol={account.symbol}
                    selectedAddresses={selectModalShownAddresses}
                    representatives={representatives.data}
                    onConfirm={handleSelectConfirm}
                    onClose={closeSelectModal}
                />
            )}

            {isReassignModalOpen && (
                <TronReassignVotesModal
                    allocations={allocations}
                    totalVotes={totalVotes}
                    representatives={representatives.data}
                    onConfirm={handleReassignConfirm}
                    onClose={() => setIsReassignModalOpen(false)}
                />
            )}
        </Column>
    );
};
