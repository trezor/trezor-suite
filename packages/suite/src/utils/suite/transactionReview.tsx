import { AssetSymbol } from '@suite/assets';
import { type ExtendedMessageDescriptor, type TranslationKey } from '@suite/intl';
import { toTokenAddress } from '@suite-common/tokens';
import {
    type FormStateTrading,
    type StakeType,
    type TronStakingFormState,
} from '@suite-common/wallet-types';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import {
    type EvmTransactionPurpose,
    getWrappedNativeSymbol,
} from '@trezor/network-ethereum-suite-common';
import { type NetworkSymbol } from '@trezor/network-module-types';

type ActionSource = 'heading' | 'button';

type GetTransactionReviewModalActionTranslationParams = {
    symbol: NetworkSymbol;
    stakeType: StakeType | null | undefined;
    evmTxType: EvmTransactionPurpose | undefined;
    tradingSection: FormStateTrading['activeSection'] | undefined;
    tronStakingKind: TronStakingFormState['kind'] | undefined;
    approvalToken: TokenInfo | undefined;
    isBumpFeeRbfAction: boolean;
    isCancelRbfAction: boolean;
    isSending?: boolean;
    source: ActionSource;
};

const STAKING_ACTIONS: Partial<Record<StakeType, Record<ActionSource, TranslationKey>>> = {
    stake: { heading: 'TR_EARN_STAKE_TOKEN', button: 'TR_STAKE_STAKE' },
    unstake: { heading: 'TR_STAKE_UNSTAKE_TOKEN', button: 'TR_STAKE_UNSTAKE' },
    claim: { heading: 'TR_STAKE_CLAIM_TOKEN', button: 'TR_STAKE_CLAIM' },
};

// Flows whose action reads the same whatever it is about.
const EVM_ACTIONS: Partial<Record<EvmTransactionPurpose, Record<ActionSource, TranslationKey>>> = {
    deposit: { heading: 'TR_EARN_YIELD_DEPOSIT', button: 'TR_EARN_YIELD_DEPOSIT_BUTTON' },
    withdraw: { heading: 'TR_EARN_YIELD_WITHDRAW_TITLE', button: 'TR_EARN_YIELD_WITHDRAW' },
    redeem: { heading: 'TR_EARN_YIELD_REDEEM', button: 'TR_EARN_YIELD_REDEEM' },
    claim: { heading: 'TR_EARN_YIELD_CLAIM_REWARDS', button: 'TR_EARN_YIELD_CLAIM' },
};

const TRON_STAKING_ACTIONS: Record<TronStakingFormState['kind'], TranslationKey> = {
    freeze: 'TR_EARN_TRON_FREEZE',
    unstake: 'TR_EARN_TRON_UNSTAKE_TITLE',
    vote: 'TR_EARN_TRON_VOTE',
    withdraw: 'TR_EARN_TRON_WITHDRAW_TITLE',
    claim: 'TR_EARN_TRON_CLAIM_TITLE',
};

/**
 * What the review calls its action. Staking names it first, then a replaced transaction, then
 * what the transaction itself does.
 */
export const getTransactionReviewModalActionTranslation = ({
    symbol,
    stakeType,
    evmTxType,
    tradingSection,
    tronStakingKind,
    approvalToken,
    isBumpFeeRbfAction,
    isCancelRbfAction,
    isSending,
    source,
}: GetTransactionReviewModalActionTranslationParams): ExtendedMessageDescriptor => {
    const stakingAction = stakeType && STAKING_ACTIONS[stakeType];
    if (stakingAction) {
        return {
            id: stakingAction[source],
            values: { symbol: <AssetSymbol networkSymbol={symbol} /> },
        };
    }

    if (isBumpFeeRbfAction) return { id: 'TR_REPLACE_TX' };
    if (isCancelRbfAction) return { id: 'TR_CANCEL_TX_BUTTON' };

    // Approvals are signed from trading and from earn alike, so the calldata names the action,
    // not the form or the page it was opened from.
    if (evmTxType === 'approve' || evmTxType === 'revoke') {
        const isApprove = evmTxType === 'approve';
        if (source === 'button' || !approvalToken?.symbol) {
            return { id: isApprove ? 'TR_APPROVE_DATA_TITLE' : 'TR_REVOKE_DATA_TITLE' };
        }

        return {
            id: isApprove
                ? 'TR_APPROVAL_APPROVE_TOKEN_SPENDING'
                : 'TR_APPROVAL_REVOKE_TOKEN_SPENDING',
            values: {
                displaySymbol: (
                    <AssetSymbol
                        networkSymbol={symbol}
                        contractAddress={toTokenAddress(approvalToken.contract)}
                    />
                ),
            },
        };
    }

    if (tradingSection === 'sell') return { id: 'TR_TRADING_SELL' };
    if (tradingSection === 'exchange') return { id: 'TR_TRADING_SWAP' };

    if (evmTxType === 'wrap' || evmTxType === 'unwrap') {
        const isWrap = evmTxType === 'wrap';
        if (source === 'button') {
            return { id: isWrap ? 'TR_WRAP_NATIVE_TOKEN' : 'TR_UNWRAP_NATIVE_TOKEN' };
        }

        return {
            id: isWrap ? 'TR_EARN_YIELD_WRAP_TITLE' : 'TR_EARN_YIELD_UNWRAP_TITLE',
            values: {
                nativeSymbol: <AssetSymbol networkSymbol={symbol} />,
                tokenSymbol: getWrappedNativeSymbol(symbol),
            },
        };
    }

    const evmAction = evmTxType && EVM_ACTIONS[evmTxType];
    if (evmAction) return { id: evmAction[source] };

    if (tronStakingKind) return { id: TRON_STAKING_ACTIONS[tronStakingKind] };

    return { id: isSending ? 'TR_CONFIRMING_TX' : 'SEND_TRANSACTION' };
};
