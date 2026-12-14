import { type SelectedAccountRootState, selectSelectedAccount } from '@suite/account';
import { type DeviceLockRootState, selectIsDeviceLocked } from '@suite/device';
import { type SuiteLifecycleRootState, selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { type TorRootState, selectIsTorEnabled } from '@suite/tor';
import {
    type DeviceRootState,
    selectDeviceStatus,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    Feature,
    type MessageSystemRootState,
    selectFeatureConfig,
    selectIsFeatureDisabled,
} from '@suite-common/message-system';
import {
    type AccountsRootState,
    type TransactionsRootState,
    selectAccountByKey,
    selectAccountTransactions,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { getInputSize, getOutputSize } from '@trezor/coinjoin';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

import { type CoinjoinState } from './coinjoinTypes';
import {
    breakdownCoinjoinBalance,
    calculateAnonymityProgress,
    calculateAverageAnonymityGainPerRound,
    getMaxFeePerVbyte,
    getMaxRounds,
    getSkipRounds,
    isCoinjoinSupportedSymbol,
} from './coinjoinUtils';
import {
    CLIENT_STATUS_FALLBACK,
    type CoinjoinSymbol,
    DEFAULT_TARGET_ANONYMITY,
    FEE_RATE_MEDIAN_FALLBACK,
    MAX_COORDINATOR_FEE_RATE,
    MIN_ANONYMITY_GAINED_PER_ROUND,
    SKIP_ROUNDS_BY_DEFAULT,
    UNECONOMICAL_COINJOIN_THRESHOLD,
    ZKSNACKS_LEGAL_DOCUMENTS_VERSION,
    getCoinjoinConfig,
} from './config';

export type CoinjoinRootState = {
    wallet: {
        coinjoin: CoinjoinState;
    };
};

const createMemoizedSelector = createWeakMapSelector.withTypes<CoinjoinRootState>();

export const selectCoinjoinAccounts = (state: CoinjoinRootState) => state.wallet.coinjoin.accounts;

export const selectCoinjoinIsPreloading = (state: CoinjoinRootState) =>
    state.wallet.coinjoin.isPreloading;

export const selectCoinjoinClients = (state: CoinjoinRootState) => state.wallet.coinjoin.clients;

export const selectCoinjoinDebug = (state: CoinjoinRootState) => state.wallet.coinjoin.debug;

export const selectCoinjoinServerEnvironment = (state: CoinjoinRootState, symbol: NetworkSymbol) =>
    selectCoinjoinDebug(state)?.coinjoinServerEnvironment?.[symbol];

export const selectCoinjoinConfigOverride = (state: CoinjoinRootState, symbol: NetworkSymbol) =>
    selectCoinjoinDebug(state)?.coinjoinConfigOverride?.[symbol];

export const selectCoinjoinConfig = (state: CoinjoinRootState) => state.wallet.coinjoin.config;

export const selectRoundsDurationInHours = (state: CoinjoinRootState) =>
    state.wallet.coinjoin.config.roundsDurationInHours;

export const selectRoundsFailRateBuffer = (state: CoinjoinRootState) =>
    state.wallet.coinjoin.config.roundsFailRateBuffer;

export const selectMaxMiningFeeModifier = (state: CoinjoinRootState) =>
    state.wallet.coinjoin.config.maxMiningFeeModifier;

export const selectMaxMiningFeeConfig = (state: CoinjoinRootState) =>
    state.wallet.coinjoin.config.maxFeePerVbyte;

export const selectCoinjoinAccountByKey = (
    state: CoinjoinRootState,
    accountKey: AccountKey | null,
) => {
    const coinjoinAccounts = selectCoinjoinAccounts(state);

    return coinjoinAccounts.find(account => account.key === accountKey);
};

export const selectCoinjoinClient = (state: CoinjoinRootState, accountKey: AccountKey | null) => {
    const coinjoinAccount = selectCoinjoinAccountByKey(state, accountKey);
    const clients = selectCoinjoinClients(state);

    return coinjoinAccount?.symbol && clients[coinjoinAccount?.symbol];
};

export const selectSessionByAccountKey = (state: CoinjoinRootState, accountKey: AccountKey) => {
    const coinjoinAccount = selectCoinjoinAccountByKey(state, accountKey);

    return coinjoinAccount?.session;
};

export const selectTargetAnonymityByAccountKey = (
    state: CoinjoinRootState,
    accountKey: AccountKey | null,
) => {
    const coinjoinAccount = selectCoinjoinAccountByKey(state, accountKey);
    if (!coinjoinAccount) return;

    return coinjoinAccount.setup?.targetAnonymity ?? DEFAULT_TARGET_ANONYMITY;
};

// The same merge initCoinjoinServiceThunk hands to the client.
const selectCoinjoinNetworkConfig = (state: CoinjoinRootState, symbol: CoinjoinSymbol) => {
    const config = getCoinjoinConfig(symbol, selectCoinjoinServerEnvironment(state, symbol));

    return { ...config, ...selectCoinjoinConfigOverride(state, symbol) };
};

// Mixing needs a coordinator. The public ones shut down, so btc and test have one only when it is
// passed at startup through `--state.wallet.coinjoin.debug.coinjoinConfigOverride.<symbol>`, while
// regtest keeps its local one. The message-system flag can still turn coinjoin off remotely.
export const selectIsMixingEnabled = (
    state: CoinjoinRootState & MessageSystemRootState,
    symbol: NetworkSymbol,
) => {
    if (!isCoinjoinSupportedSymbol(symbol) || selectIsFeatureDisabled(state, Feature.coinjoin)) {
        return false;
    }

    return !!selectCoinjoinNetworkConfig(state, symbol).coordinatorUrl;
};

// Holding low-anonymity coins back only protects something where coins went through a coinjoin
// round or can still go through one; any other Privacy account spends like a standard account.
export const selectIsSpendingRestrictedByAccountKey = (
    state: CoinjoinRootState & MessageSystemRootState & TransactionsRootState,
    accountKey: AccountKey,
) => {
    const coinjoinAccount = selectCoinjoinAccountByKey(state, accountKey);
    if (!coinjoinAccount) return false;

    return (
        selectIsMixingEnabled(state, coinjoinAccount.symbol) ||
        selectAccountTransactions(state, accountKey).some(({ type }) => type === 'joint')
    );
};

// Target anonymity as the spending path sees it. Mixing surfaces keep reading the stored target
// through `selectTargetAnonymityByAccountKey`.
export const selectEffectiveTargetAnonymityByAccountKey = (
    state: CoinjoinRootState & MessageSystemRootState & TransactionsRootState,
    accountKey: AccountKey | null,
) => {
    const targetAnonymity = selectTargetAnonymityByAccountKey(state, accountKey);
    if (targetAnonymity === undefined || !accountKey) return targetAnonymity;

    return selectIsSpendingRestrictedByAccountKey(state, accountKey) ? targetAnonymity : 1;
};

export const selectCurrentCoinjoinBalanceBreakdown = (
    state: CoinjoinRootState & SelectedAccountRootState,
) => {
    const selectedAccount = selectSelectedAccount(state);
    const targetAnonymity = selectedAccount
        ? selectTargetAnonymityByAccountKey(state, selectedAccount.key)
        : undefined;

    const { addresses, utxo: utxos } = selectedAccount || {};

    const balanceBreakdown = breakdownCoinjoinBalance({
        targetAnonymity,
        anonymitySet: addresses?.anonymitySet,
        utxos,
    });

    return balanceBreakdown;
};

export const selectRegisteredUtxosByAccountKey = createMemoizedSelector(
    [selectCoinjoinAccountByKey],
    coinjoinAccount => {
        if (!coinjoinAccount?.prison) return;
        const { prison, session, transactionCandidates } = coinjoinAccount;

        return Object.keys(prison).reduce<typeof prison>((result, key) => {
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const inmate: (typeof prison)[string] = prison[key];
            // select **only** inmates with assigned roundId (signed in current round or promised to future blaming round)
            if (
                inmate.roundId &&
                (session || transactionCandidates?.some(tx => tx.roundId === inmate.roundId))
            ) {
                result[key] = inmate;
            }

            return result;
        }, {});
    },
);

export const selectSessionProgressByAccountKey = (
    state: AccountsRootState & CoinjoinRootState,
    accountKey: AccountKey | null,
) => {
    const relatedAccount = selectAccountByKey(state, accountKey);
    const targetAnonymity = selectTargetAnonymityByAccountKey(state, accountKey);

    const { addresses, balance, utxo: utxos } = relatedAccount || {};

    if (!balance || !utxos) {
        return 0;
    }

    const progress = calculateAnonymityProgress({
        targetAnonymity,
        anonymitySet: addresses?.anonymitySet,
        utxos,
    });

    return progress;
};

export const selectCurrentCoinjoinSession = (
    state: CoinjoinRootState & SelectedAccountRootState,
) => {
    const selectedAccount = selectSelectedAccount(state);
    const coinjoinAccounts = selectCoinjoinAccounts(state);

    const currentCoinjoinAccount = coinjoinAccounts.find(
        account => account.key === selectedAccount?.key,
    );

    const { session } = currentCoinjoinAccount || {};

    return session;
};

export const selectCurrentTargetAnonymity = (
    state: CoinjoinRootState & SelectedAccountRootState,
) => {
    const selectedAccount = selectSelectedAccount(state);
    const targetAnonymity = selectedAccount
        ? selectTargetAnonymityByAccountKey(state, selectedAccount.key)
        : undefined;

    return targetAnonymity;
};

const isRoundPhaseCritical = (roundPhase?: number) => (roundPhase ?? 0) > 0;

export const selectIsAnySessionInCriticalPhase = (state: CoinjoinRootState) => {
    const coinjoinAccounts = selectCoinjoinAccounts(state);

    return coinjoinAccounts.some(acc => isRoundPhaseCritical(acc.session?.roundPhase));
};

export const selectIsAccountWithSessionInCriticalPhaseByAccountKey = (
    state: CoinjoinRootState,
    accountKey: AccountKey,
) => {
    const coinjoinAccount = selectCoinjoinAccountByKey(state, accountKey);

    return isRoundPhaseCritical(coinjoinAccount?.session?.roundPhase);
};

export const selectIsAccountWithSessionByAccountKey = (
    state: CoinjoinRootState,
    accountKey: AccountKey,
) => {
    const coinjoinAccounts = selectCoinjoinAccounts(state);

    return coinjoinAccounts.find(a => a.key === accountKey && a.session && !a.session.paused);
};

export const selectFeeRateMedianByAccountKey = (
    state: CoinjoinRootState,
    accountKey: AccountKey,
) => {
    const coinjoinClient = selectCoinjoinClient(state, accountKey);

    return coinjoinClient?.feeRateMedian || FEE_RATE_MEDIAN_FALLBACK;
};

export const selectDefaultMaxMiningFeeByAccountKey = (
    state: CoinjoinRootState,
    accountKey: AccountKey,
) => {
    const feeRateMedian = selectFeeRateMedianByAccountKey(state, accountKey);
    const maxMiningFeeModifier = selectMaxMiningFeeModifier(state);
    const maxMiningFeeConfig = selectMaxMiningFeeConfig(state); // value defined in message system config has priority over default value (but not over custom value set by user)

    return maxMiningFeeConfig ?? getMaxFeePerVbyte(feeRateMedian, maxMiningFeeModifier);
};

// Coordinator fee rate a new session authorizes on the device: the rate of the coordinator's last
// round, capped by the network config or MAX_COORDINATOR_FEE_RATE.
export const selectMaxCoordinatorFeeRateByAccountKey = (
    state: CoinjoinRootState,
    accountKey: AccountKey,
) => {
    const coinjoinAccount = selectCoinjoinAccountByKey(state, accountKey);
    const coinjoinClient = selectCoinjoinClient(state, accountKey);

    if (!coinjoinAccount || !coinjoinClient || !isCoinjoinSupportedSymbol(coinjoinAccount.symbol)) {
        return;
    }

    const config = selectCoinjoinNetworkConfig(state, coinjoinAccount.symbol);

    return Math.min(
        coinjoinClient.coordinationFeeRate.rate,
        config.maxCoordinatorFeeRate ?? MAX_COORDINATOR_FEE_RATE,
    );
};

export const selectMinAllowedInputWithFee = (state: CoinjoinRootState, accountKey: AccountKey) => {
    const coinjoinClient = selectCoinjoinClient(state, accountKey);
    const status = coinjoinClient || CLIENT_STATUS_FALLBACK;
    const minAllowedInput = status.allowedInputAmounts.min;
    const txSize = getInputSize('Taproot') + getOutputSize('Taproot');

    // Add estimated fee based on weekly median fee rate.
    return minAllowedInput + txSize * status.feeRateMedian;
};

export const selectIsNothingToAnonymizeByAccountKey = (
    state: AccountsRootState & CoinjoinRootState,
    accountKey: AccountKey,
) => {
    const minAllowedInputWithFee = selectMinAllowedInputWithFee(state, accountKey);
    const account = selectAccountByKey(state, accountKey);
    const targetAnonymity =
        selectTargetAnonymityByAccountKey(state, accountKey) ?? DEFAULT_TARGET_ANONYMITY;

    const anonymitySet = account?.addresses?.anonymitySet || {};
    const utxos = account?.utxo || [];

    // Return true if all non-private funds are too small.
    return utxos
        .filter(utxo => (anonymitySet[utxo.address] ?? 1) < targetAnonymity)
        .every(utxo => new BigNumber(utxo.amount).lt(minAllowedInputWithFee));
};

export const selectWeightedAnonymityByAccountKey = (
    state: AccountsRootState & CoinjoinRootState,
    accountKey: AccountKey,
) => {
    const account = selectAccountByKey(state, accountKey);
    const targetAnonymity =
        selectTargetAnonymityByAccountKey(state, accountKey) ?? DEFAULT_TARGET_ANONYMITY;

    const anonymitySet = account?.addresses?.anonymitySet || {};
    const utxos = account?.utxo || [];
    const weightedAnonymitySum = BigNumber.sum(
        0,
        ...utxos.map(utxo =>
            new BigNumber(utxo.amount).times(
                Math.min(targetAnonymity, anonymitySet[utxo.address] || 1),
            ),
        ),
    );
    const amountsSum = BigNumber.sum(0, ...utxos.map(utxo => utxo.amount));

    return amountsSum.isZero() ? 1 : weightedAnonymitySum.div(amountsSum).toNumber();
};

export const selectRoundsNeededByAccountKey = (
    state: AccountsRootState & CoinjoinRootState,
    accountKey: AccountKey,
) => {
    const coinjoinAccount = selectCoinjoinAccountByKey(state, accountKey);
    const targetAnonymity =
        selectTargetAnonymityByAccountKey(state, accountKey) ?? DEFAULT_TARGET_ANONYMITY;
    const weightedAnonymity = selectWeightedAnonymityByAccountKey(state, accountKey);
    const defaultAnonymityGainPerRound = state.wallet.coinjoin.config.averageAnonymityGainPerRound;

    const averageAnonymityGainPerRound = calculateAverageAnonymityGainPerRound(
        defaultAnonymityGainPerRound,
        coinjoinAccount?.anonymityGains?.history,
    );

    return Math.ceil(
        (targetAnonymity - weightedAnonymity) /
            Math.max(averageAnonymityGainPerRound, MIN_ANONYMITY_GAINED_PER_ROUND),
    );
};

export const selectRoundsLeftByAccountKey = (state: CoinjoinRootState, accountKey: AccountKey) => {
    const coinjoinSession = selectSessionByAccountKey(state, accountKey);

    if (!coinjoinSession) {
        return 0;
    }

    const { maxRounds, signedRounds } = coinjoinSession;

    return maxRounds - signedRounds.length;
};

export const selectHasAnonymitySetError = (state: SelectedAccountRootState) => {
    const selectedAccount = selectSelectedAccount(state);

    if (!selectedAccount) {
        return false;
    }

    const { addresses, utxo: utxos } = selectedAccount;

    const hasFaultyAnonymitySet = !utxos?.every(
        ({ address }) => addresses?.anonymitySet?.[address] !== undefined,
    );

    return hasFaultyAnonymitySet;
};

export const selectCoinjoinSessionBlockerByAccountKey = (
    state: CoinjoinRootState &
        DeviceRootState &
        DeviceLockRootState &
        MessageSystemRootState &
        SelectedAccountRootState &
        SuiteLifecycleRootState &
        TorRootState,
    accountKey: AccountKey | null,
) => {
    if (accountKey === null) {
        return;
    }

    if (selectSessionByAccountKey(state, accountKey)?.starting) {
        return 'SESSION_STARTING';
    }
    if (selectIsFeatureDisabled(state, Feature.coinjoin)) {
        return 'FEATURE_DISABLED';
    }
    if (selectCoinjoinClient(state, accountKey)?.status === 'unavailable') {
        return 'COORDINATOR_UNAVAILABLE';
    }
    if (!selectIsSuiteOnline(state)) {
        return 'OFFLINE';
    }
    if (selectIsNothingToAnonymizeByAccountKey(state, accountKey)) {
        return 'NOTHING_TO_ANONYMIZE';
    }
    if (!selectIsTorEnabled(state)) {
        return 'TOR_DISABLED';
    }
    // TODO(device-key): Check the device of the `accountKey` account; restoring paused sessions
    // evaluates this for every coinjoin account, not only for accounts of the selected device.
    if (
        !['connected', 'firmware-recommended'].includes(
            selectDeviceStatus(state, selectSelectedDeviceKey(state)) ?? '',
        )
    ) {
        return 'DEVICE_DISCONNECTED';
    }
    const account = selectAccountByKey(state, accountKey);
    if (account?.backendType === 'coinjoin' && account?.status === 'out-of-sync') {
        return 'ACCOUNT_OUT_OF_SYNC';
    }
    if (selectIsDeviceLocked(state)) {
        return 'DEVICE_LOCKED';
    }
    if (selectHasAnonymitySetError(state)) {
        return 'ANONYMITY_ERROR';
    }
};

export const selectCurrentCoinjoinWheelStates = (
    state: CoinjoinRootState &
        DeviceRootState &
        DeviceLockRootState &
        MessageSystemRootState &
        SelectedAccountRootState &
        SuiteLifecycleRootState &
        TorRootState,
) => {
    const { notAnonymized } = selectCurrentCoinjoinBalanceBreakdown(state);
    const { key, balance } = selectSelectedAccount(state) || {};
    const coinjoinAccount = selectCoinjoinAccountByKey(state, key || null);
    const coinjoinClient = selectCoinjoinClient(state, key || null);
    const sessionProgress = selectSessionProgressByAccountKey(state, key || null);

    const coinjoinSessionBlocker = selectCoinjoinSessionBlockerByAccountKey(state, key || null);

    const { paused } = coinjoinAccount?.session || {};

    // session states
    const isSessionActive = !!coinjoinAccount?.session;
    const isPaused = !!paused;
    const isLoading = coinjoinSessionBlocker === 'SESSION_STARTING';
    const isAutoStopEnabled = coinjoinAccount?.session?.isAutoStopEnabled;
    const isCriticalPhase = isRoundPhaseCritical(coinjoinAccount?.session?.roundPhase);

    // account states
    const isAccountEmpty = !balance || balance === '0';
    const isNonePrivate = sessionProgress === 0;
    const isAllPrivate = notAnonymized === '0';
    const isCoinjoinUneco = !!balance && new BigNumber(balance).lt(UNECONOMICAL_COINJOIN_THRESHOLD);

    const agreedToLegalDocumentVersions = coinjoinAccount?.agreedToLegalDocumentVersions;
    const latestTezorLegalDocumentVersion = state.wallet.coinjoin.config.legalDocumentsVersion;
    const latestZkSNACKsLegalDocumentVersion =
        coinjoinClient?.version?.legalDocumentsVersion ?? ZKSNACKS_LEGAL_DOCUMENTS_VERSION;

    const isLegalDocumentConfirmed =
        agreedToLegalDocumentVersions?.zkSNACKs === latestZkSNACKsLegalDocumentVersion &&
        agreedToLegalDocumentVersions.trezor === latestTezorLegalDocumentVersion;

    // error state
    const isResumeBlockedByLastingIssue =
        !!coinjoinSessionBlocker &&
        !['DEVICE_LOCKED', 'SESSION_STARTING'].includes(coinjoinSessionBlocker);

    return {
        isSessionActive,
        isPaused,
        isLoading,
        isAutoStopEnabled,
        isCriticalPhase,
        isAccountEmpty,
        isNonePrivate,
        isAllPrivate,
        isResumeBlockedByLastingIssue,
        isCoinjoinUneco,
        isLegalDocumentConfirmed,
    };
};

// return tuple of arguments used by startCoinjoinSession action
export const selectStartCoinjoinSessionArguments = (
    state: CoinjoinRootState & SelectedAccountRootState,
    accountKey: AccountKey,
) => {
    const selectedAccount = selectSelectedAccount(state);
    const coinjoinAccount = selectCoinjoinAccountByKey(state, accountKey);
    const maxCoordinatorFeeRate = selectMaxCoordinatorFeeRateByAccountKey(state, accountKey);
    const roundsNeeded = selectRoundsNeededByAccountKey(state, accountKey);
    const roundsFailRateBuffer = selectRoundsFailRateBuffer(state);
    const defaultMaxMiningFee = selectDefaultMaxMiningFeeByAccountKey(state, accountKey);
    const targetAnonymity =
        selectTargetAnonymityByAccountKey(state, accountKey) ?? DEFAULT_TARGET_ANONYMITY;

    // Without a coinjoin client there is no fee rate to authorize.
    if (!selectedAccount || !coinjoinAccount || maxCoordinatorFeeRate === undefined) return;

    const maxFeePerKvbyte = (coinjoinAccount.setup?.maxFeePerVbyte ?? defaultMaxMiningFee) * 1000; // Transform to kvB.
    const maxRounds = getMaxRounds(roundsNeeded, roundsFailRateBuffer);
    const skipRounds = getSkipRounds(
        coinjoinAccount.setup ? coinjoinAccount.setup.skipRounds : SKIP_ROUNDS_BY_DEFAULT,
    );

    return [
        selectedAccount,
        {
            maxCoordinatorFeeRate,
            maxFeePerKvbyte,
            maxRounds,
            skipRounds,
            targetAnonymity,
        },
    ] as const;
};

export const selectCurrentSessionDeadlineInfo = (
    state: CoinjoinRootState & SelectedAccountRootState,
) => {
    const session = selectCurrentCoinjoinSession(state);

    const { roundPhase, roundPhaseDeadline, sessionDeadline } = session || {};

    return {
        roundPhase,
        roundPhaseDeadline,
        sessionDeadline,
    };
};

// Return true if it's not explicitly set to false in the message-system config.
export const selectIsPublic = (state: MessageSystemRootState) =>
    selectFeatureConfig(state, Feature.coinjoin)?.isPublic !== false;

export const selectIsSessionAutostopped = (state: CoinjoinRootState, accountKey: AccountKey) => {
    const currentState = selectSessionByAccountKey(state, accountKey);

    return !!currentState?.isAutoStopEnabled;
};
