import { type TokenAddress, type TokenSymbol } from '@suite-common/tokens';
import {
    type SignTransactionTimeoutError,
    type StakeLiveStateInvalidError,
} from '@suite-common/wallet-core';
import { type BottomSheetModalRef } from '@suite-native/atoms';
import { type StakingPendingTxParams } from '@suite-native/navigation';
import { type SignTransactionError } from '@trezor/network-module-suite-common-types';

export type EarnType = 'staking' | 'yield';

export type EarnFormDraftPrefix = 'stake' | 'unstake' | 'claim';

export type EarnRegionRestrictedError = { error: 'earn-region-restricted' };

export type SignStakeTransactionRejectValue =
    | EarnRegionRestrictedError
    | SignTransactionError
    | SignTransactionTimeoutError
    | StakeLiveStateInvalidError
    | { error: 'stake-preparation-failed' }
    | undefined;

export type StakingPendingModal = {
    bottomSheetRef: BottomSheetModalRef;
    isExploreDisabled: boolean;
    onExplorePress: () => void;
    pendingTransaction: StakingPendingTxParams;
};

export type YieldReviewActionStatus = 'idle' | 'signing' | 'sending';

export type YieldReviewStatus = YieldReviewActionStatus | 'signed';

export type YieldReviewSigningResult =
    'signed' | 'cancelled' | 'failed' | 'not-ready' | 'already-running';

export type YieldBroadcastTransaction = {
    txid: string;
    fee?: string;
    nonce: number;
};

export type ChooseAccountTokenBalance = {
    tokenContractAddress: TokenAddress;
    tokenDecimals?: number;
    tokenSymbol: TokenSymbol;
};
