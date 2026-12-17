import { Translation, type TranslationKey } from '@suite/intl';
import { getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type StakeType } from '@suite-common/wallet-types';

import {
    useTransactionReviewContext,
    useTransactionReviewFlow,
} from '../../../TransactionReviewContext/useTransactionReviewContext';
import { TransactionReviewAmountOutput } from '../TransactionReviewAmountOutput';
import { TransactionReviewDefaultOutput } from '../TransactionReviewDefaultOutput';
import { type TransactionReviewOutputProps } from '../TransactionReviewOutputProps';
import { TransactionReviewTextOutput } from '../TransactionReviewTextOutput';

const TITLES: Record<StakeType, TranslationKey> = {
    stake: 'TR_STAKE_STAKE',
    unstake: 'TR_STAKE_UNSTAKE',
    claim: 'TR_STAKE_CLAIM',
    'change-delegate': 'TR_STAKE_CHANGE_DELEGATE',
};

// Ethereum stakes with Everstake; the other networks stake from their own stake account.
const getDescription = (stakeType: StakeType, isEverstake: boolean): TranslationKey => {
    switch (stakeType) {
        case 'stake':
            return 'TR_STAKE_ON_EVERSTAKE';
        case 'unstake':
            return isEverstake ? 'TR_UNSTAKE_FROM_EVERSTAKE' : 'TR_UNSTAKE_FROM_STAKE_ACCOUNT';
        case 'claim':
            return isEverstake ? 'TR_CLAIM_FROM_EVERSTAKE' : 'TR_CLAIM_FROM_STAKE_ACCOUNT';
        case 'change-delegate':
            return 'TR_STAKE_CHANGE_YOUR_DELEGATE';
    }
};

/** Staking, unstaking and claiming: the rows say what happens instead of showing the contract. */
export const TransactionReviewStakingFlowOutput = ({
    output,
    state,
}: TransactionReviewOutputProps) => {
    const { networkType, symbol } = useTransactionReviewContext().account;
    const { stakeType, isRbfAction } = useTransactionReviewFlow();

    if (!stakeType) {
        return <TransactionReviewDefaultOutput output={output} state={state} />;
    }

    switch (output.type) {
        case 'address':
        case 'regular_legacy':
        case 'data':
            // The row of the bumped transaction already names what the stake does.
            if (isRbfAction && output.type !== 'data') return null;

            return (
                <TransactionReviewTextOutput id="data" title={TITLES[stakeType]} state={state}>
                    <Translation
                        id={getDescription(stakeType, networkType === 'ethereum')}
                        values={{ symbol: getNetworkDisplaySymbol(symbol) }}
                    />
                </TransactionReviewTextOutput>
            );
        case 'amount':
            return (
                <TransactionReviewAmountOutput
                    title={TITLES[stakeType]}
                    value={output.value}
                    token={output.token}
                    state={state}
                />
            );
        default:
            return <TransactionReviewDefaultOutput output={output} state={state} />;
    }
};
