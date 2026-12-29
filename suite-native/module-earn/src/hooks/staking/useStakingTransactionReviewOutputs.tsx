import { useCallback } from 'react';

import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { Text } from '@suite-native/atoms';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { isSupportedEthStakingNetworkSymbol } from '@trezor/network-ethereum-suite-common';

import { type EarnFormDraftPrefix } from '../../types';

const titleTranslationId: Record<EarnFormDraftPrefix, TxKeyPath> = {
    stake: 'earn.stake',
    unstake: 'earn.unstake',
    claim: 'earn.claim',
};

const descriptionTranslationId: Record<EarnFormDraftPrefix, TxKeyPath> = {
    stake: 'earn.stakeOutputItem.description',
    unstake: 'earn.unstakeOutputItem.description',
    claim: 'earn.claimOutputItem.description',
};

const everstakeDescriptionTranslationId: Record<
    Extract<EarnFormDraftPrefix, 'unstake' | 'claim'>,
    TxKeyPath
> = {
    unstake: 'earn.unstakeOutputItem.descriptionEverstake',
    claim: 'earn.claimOutputItem.descriptionEverstake',
};

interface UseStakingTransactionReviewOutputsProps {
    account: Account | null;
    stakeType: EarnFormDraftPrefix;
    providerName: string | undefined;
}

export const useStakingTransactionReviewOutputs = ({
    account,
    stakeType,
    providerName,
}: UseStakingTransactionReviewOutputsProps) => {
    const titleId = titleTranslationId[stakeType];
    const getOutputTitle = useCallback(() => <Translation id={titleId} />, [titleId]);

    const getOutputValue = useCallback(() => {
        if (!account) return null;

        const displaySymbol = getNetworkDisplaySymbol(account.symbol);

        if (stakeType === 'stake' && !providerName) {
            return (
                <Text variant="body-sm">
                    <Translation id="earn.stakeToken" values={{ displaySymbol }} />
                </Text>
            );
        }

        const isEverstakeStaking =
            stakeType !== 'stake' && isSupportedEthStakingNetworkSymbol(account.symbol);

        return (
            <Text variant="body-sm">
                <Translation
                    id={
                        isEverstakeStaking
                            ? everstakeDescriptionTranslationId[stakeType]
                            : descriptionTranslationId[stakeType]
                    }
                    values={{ displaySymbol, providerName }}
                />
            </Text>
        );
    }, [account, stakeType, providerName]);

    return { titleId, getOutputTitle, getOutputValue };
};
