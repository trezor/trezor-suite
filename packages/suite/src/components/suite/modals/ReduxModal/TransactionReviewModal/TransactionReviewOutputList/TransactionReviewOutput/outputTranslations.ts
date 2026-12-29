import { type TranslationKey } from '@suite/intl';
import { isApprovalFlowSupported } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { type NetworkType } from '@suite-common/wallet-config';
import { type StakeType, type TronStakingFormState } from '@suite-common/wallet-types';
import {
    type EvmApprovalPurpose,
    type EvmTransactionPurpose,
    isEvmApprovalTxByTextSignature,
} from '@trezor/network-ethereum-suite-common';

export type OutputTranslation = Record<'value' | 'label', TranslationKey>;

const getStakeTranslations = (
    stakeType: StakeType,
    networkType: NetworkType,
): OutputTranslation => {
    const isEverStake = networkType === 'ethereum';

    const translations: Record<StakeType, OutputTranslation> = {
        stake: {
            value: 'TR_STAKE_ON_EVERSTAKE',
            label: 'TR_STAKE_STAKE',
        },
        unstake: {
            value: isEverStake ? 'TR_UNSTAKE_FROM_EVERSTAKE' : 'TR_UNSTAKE_FROM_STAKE_ACCOUNT',
            label: 'TR_STAKE_UNSTAKE',
        },
        claim: {
            value: isEverStake ? 'TR_CLAIM_FROM_EVERSTAKE' : 'TR_CLAIM_FROM_STAKE_ACCOUNT',
            label: 'TR_STAKE_CLAIM',
        },
        'change-delegate': {
            value: 'TR_STAKE_CHANGE_YOUR_DELEGATE',
            label: 'TR_STAKE_CHANGE_DELEGATE',
        },
    };

    return translations[stakeType];
};

const approvalStrings: Record<EvmApprovalPurpose, OutputTranslation> = {
    approve: {
        value: 'TR_APPROVE_DESCRIPTION',
        label: 'TR_APPROVE_TITLE',
    },
    revoke: {
        value: 'TR_REVOKE_DESCRIPTION',
        label: 'TR_REVOKE_TITLE',
    },
};

export const yieldStrings: Record<
    Extract<EvmTransactionPurpose, 'deposit' | 'withdraw' | 'redeem'>,
    Record<'value' | 'label' | 'amount', TranslationKey>
> = {
    deposit: {
        value: 'TR_EARN_YIELD_REVIEW_DEPOSIT_DESCRIPTION',
        label: 'TR_EARN_YIELD_REVIEW_DEPOSIT_TITLE',
        amount: 'TR_EARN_YIELD_REVIEW_DEPOSIT_AMOUNT',
    },
    withdraw: {
        value: 'TR_EARN_YIELD_REVIEW_WITHDRAW_DESCRIPTION',
        label: 'TR_EARN_YIELD_REVIEW_WITHDRAW_TITLE',
        amount: 'TR_EARN_YIELD_REVIEW_WITHDRAW_AMOUNT',
    },
    redeem: {
        value: 'TR_EARN_YIELD_REVIEW_REDEEM_DESCRIPTION',
        label: 'TR_EARN_YIELD_REVIEW_REDEEM_TITLE',
        amount: 'TR_EARN_YIELD_REVIEW_REDEEM_AMOUNT',
    },
};

export const isYieldAction = (
    evmTxType: EvmTransactionPurpose | undefined,
): evmTxType is keyof typeof yieldStrings =>
    !!evmTxType && Object.keys(yieldStrings).includes(evmTxType);

type WrappedNativeAction = Extract<EvmTransactionPurpose, 'wrap' | 'unwrap'>;

export const isWrappedNativeAction = (
    evmTxType: EvmTransactionPurpose | undefined,
): evmTxType is WrappedNativeAction => evmTxType === 'wrap' || evmTxType === 'unwrap';

// Mirrors the firmware's clear-signing "Intent" screen, which reads "Wrap ETH to WETH" /
// "Unwrap WETH to ETH" for a canonical WETH deposit()/withdraw().
export const wrappedNativeIntentStrings: Record<WrappedNativeAction, TranslationKey> = {
    wrap: 'TR_EARN_YIELD_WRAP_TITLE',
    unwrap: 'TR_EARN_YIELD_UNWRAP_TITLE',
};

type GetFlowCopyParams = {
    networkType: NetworkType;
    device: TrezorDevice;
    stakeType?: StakeType;
    evmTxType?: EvmTransactionPurpose;
    tronStaking?: TronStakingFormState;
};

/**
 * How the flow in review names its recipient, amount and data rows (`label`) and what it says in
 * place of the raw address or calldata (`value`). `null` for a plain payment.
 */
export const getFlowCopy = ({
    networkType,
    device,
    stakeType,
    evmTxType,
    tronStaking,
}: GetFlowCopyParams): OutputTranslation | null => {
    if (isEvmApprovalTxByTextSignature(evmTxType)) {
        return isApprovalFlowSupported(device) ? approvalStrings[evmTxType] : null;
    }

    if (stakeType) {
        return getStakeTranslations(stakeType, networkType);
    }

    if (isYieldAction(evmTxType)) {
        return yieldStrings[evmTxType];
    }

    if (evmTxType === 'claim') {
        return {
            value: 'TR_EARN_YIELD_REVIEW_CLAIM_TITLE',
            label: 'TR_EARN_YIELD_REVIEW_CLAIM_TITLE',
        };
    }

    // Staking for a resource goes to the account's own address, not to a recipient.
    if (tronStaking?.kind === 'freeze' || tronStaking?.kind === 'unstake') {
        return { value: 'TR_ADDRESS', label: 'TR_ADDRESS' };
    }

    return null;
};
