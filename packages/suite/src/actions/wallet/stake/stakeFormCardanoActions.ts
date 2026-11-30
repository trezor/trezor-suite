import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';

import {
    type DesktopAnalyticsDep,
    type StakingCardanoPoolDelegationPayload,
    events,
} from '@suite/analytics';
import { type DeviceRootState, selectAccountSigningDevice } from '@suite-common/device';
import {
    type StakingRootState,
    getCachedStakingProductInfo,
    selectStakeableStakingProductDescriptorBySymbol,
} from '@suite-common/earn-staking';
import { type AdaPools } from '@suite-common/earn-staking-api';
import { type StakingProductTarget } from '@suite-common/earn-staking-common';
import { type QueryClient, type QueryClientDep } from '@suite-common/react-query';
import { type TrezorDevice } from '@suite-common/suite-types';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    EVERSTAKE_POOL_NAMES,
    type NetworkSymbol,
    getNetworkDisplaySymbol,
} from '@suite-common/wallet-config';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';
import {
    type AccountVotingDelegation,
    type BlockchainRootState,
    MIN_CARDANO_AMOUNT_FOR_STAKING,
    MIN_CARDANO_BALANCE_FOR_STAKING,
    MIN_CARDANO_FOR_WITHDRAWALS,
    type StakeRootState,
    type VotingDelegationOption,
    calculateStakeFormTransaction,
    composeStakingTransaction,
    decodeCardanoDrepId,
    getCardanoAccountPoolId,
    hasCardanoLiveVoteDelegation,
    isCardanoStakedWithEverstake,
    isCardanoWithdrawalBlockedByMissingDrep,
    isEarnSigningCancelled,
    selectBestCardanoPool,
    selectCardanoProtocolParameters,
    selectStakeVotingDelegation,
} from '@suite-common/wallet-core';
import {
    type Account,
    type CardanoAction,
    type ComposeActionContext,
    type ExternalOutput,
    type PrecomposedLevels,
    type PrecomposedTransaction,
    type PrecomposedTransactionError,
    type PrecomposedTransactionFinal,
    type StakeFormState,
    type StakeType,
} from '@suite-common/wallet-types';
import {
    asAmountSubunit,
    getDelegationCertificates,
    getUnusedChangeAddress,
    getVotingCertificates,
    isTestnet,
    networkAmountToSmallestUnit,
    subunitsToUnits,
} from '@suite-common/wallet-utils';
import type { CardanoProtocolParameters } from '@trezor/blockchain-link-types';
import TrezorConnect, { type FeeLevel, PROTO } from '@trezor/connect';
import { ERRORS } from '@trezor/connect-common';
import { type ErrorCode } from '@trezor/connect-common/src/constants/errors';
import {
    getAddressParameters,
    getDerivationType,
    getNetworkId,
    getProtocolMagic,
    getStakingPath,
} from '@trezor/network-cardano-suite-common';
import type { EstimatedFee } from '@trezor/network-solana/types'; // TODO should be Cardano instead?
import { type WithServices, weakMapMemoize } from '@trezor/redux-utils';
import { BigNumber } from '@trezor/utils';

/**
 * TrezorConnect error messages may embed the rejected payload verbatim — `@trezor/schema-utils`
 * builds `Invalid parameter "account.utxo" (= [{"txid":…,"address":…}])` out of the params it
 * validates. Such a message must never travel any further, because an uncaught rejection ends up
 * in Sentry through its global unhandled-rejection handler. Only the error code, a fixed enum,
 * is safe to carry.
 */
export class CardanoComposeError extends Error {
    readonly code: ErrorCode;

    constructor(code: ErrorCode) {
        super(`cardanoComposeTransaction failed (${code})`);
        this.name = 'CardanoComposeError';
        this.code = code;
    }
}

// The pool shape the pool choice and the delegation analytics read: a target without a rate or a
// saturation cannot be ranked and is left out.
export const getCardanoPoolsFromTargets = weakMapMemoize(
    (targets: readonly StakingProductTarget[]): AdaPools['pools'] =>
        targets.flatMap(({ address, rate, saturation }) =>
            rate === null || saturation === null ? [] : [{ id: address, apy: rate, saturation }],
        ),
);

// The pools of the product the network stakes on, as the last refresh cached them; an empty cache
// leaves the pool choice to its default pool.
const getCachedCardanoPools = (
    state: StakingRootState,
    queryClient: QueryClient,
    networkSymbol: NetworkSymbol,
): AdaPools['pools'] => {
    const productId = selectStakeableStakingProductDescriptorBySymbol(state, networkSymbol)?.id;

    if (productId === undefined) {
        return [];
    }

    const productInfo = getCachedStakingProductInfo(queryClient, productId);

    return productInfo === null ? [] : getCardanoPoolsFromTargets(productInfo.targets);
};

const calculateTransaction = (
    availableBalance: string,
    output: ExternalOutput,
    feeLevel: FeeLevel,
    compareWithAmount = true,
    symbol: NetworkSymbol,
    estimatedFee?: EstimatedFee,
): PrecomposedTransaction => {
    const feeInBaseUnits = estimatedFee?.payload?.feePerTx ?? '0';

    const stakingParams = {
        feeInBaseUnits,
        minBalanceForStakingInBaseUnits: networkAmountToSmallestUnit(
            MIN_CARDANO_BALANCE_FOR_STAKING.toString(),
            symbol,
        ),
        minAmountForStakingInBaseUnits: networkAmountToSmallestUnit(
            MIN_CARDANO_AMOUNT_FOR_STAKING.toString(),
            symbol,
        ),
        minAmountForWithdrawalInBaseUnits: networkAmountToSmallestUnit(
            MIN_CARDANO_FOR_WITHDRAWALS.toString(),
            symbol,
        ),
    };

    const estimatedFeeLevel = { ...feeLevel, ...estimatedFee?.payload };

    return calculateStakeFormTransaction(
        availableBalance,
        output,
        estimatedFeeLevel,
        compareWithAmount,
        symbol,
        stakingParams,
        estimatedFee,
    );
};

const getConfirmedVoteDrep = (
    confirmedOption: VotingDelegationOption | undefined,
): { type: PROTO.CardanoDRepType; hex?: string } | null => {
    switch (confirmedOption?.type) {
        case 'another_drep':
            return decodeCardanoDrepId(confirmedOption.drepId);
        case 'everstake':
            return { type: PROTO.CardanoDRepType.KEY_HASH, hex: CARDANO_EVERSTAKE_DREP.hex };
        case 'no_confidence':
            return { type: PROTO.CardanoDRepType.NO_CONFIDENCE };
        case 'abstain':
        case 'current':
        case undefined:
            return { type: PROTO.CardanoDRepType.ABSTAIN };
    }
};

type PrepareTxPlanParams = {
    account: Account;
    action: CardanoAction;
    cardanoPools: AdaPools['pools'];
    votingDelegation?: AccountVotingDelegation;
    protocolParameters?: CardanoProtocolParameters;
};

export const prepareTxPlan = async ({
    account,
    action,
    cardanoPools,
    votingDelegation,
    protocolParameters,
}: PrepareTxPlanParams) => {
    if (account?.networkType !== 'cardano') return;

    const changeAddress = getUnusedChangeAddress(account.addresses?.change);
    const stakingPath = getStakingPath(account);

    const {
        rewards: rewardsAmount,
        address: stakeAddress,
        isActive: isStakingActive,
    } = account?.misc?.staking ?? {};

    if (!changeAddress || !account.utxo || !account.addresses) {
        return null;
    }

    if (action === 'withdrawal' && (!stakeAddress || !new BigNumber(rewardsAmount ?? '0').gt(0))) {
        return null;
    }

    if (
        (action === 'withdrawal' || action === 'deregister') &&
        isCardanoWithdrawalBlockedByMissingDrep(account)
    ) {
        return null;
    }

    const addressParameters = getAddressParameters(account, changeAddress.path);

    const selectedPool = selectBestCardanoPool(cardanoPools, getCardanoAccountPoolId(account));

    const certificates = [];

    if (action === 'delegate') {
        if (!selectedPool) {
            return null;
        }

        certificates.push(
            ...getDelegationCertificates(stakingPath, selectedPool?.hex, !isStakingActive),
        );
    }

    const confirmedOption =
        votingDelegation?.accountKey === account.key ? votingDelegation.option : undefined;

    const isKeepingCurrentVote =
        confirmedOption?.type === 'current' && hasCardanoLiveVoteDelegation(account);

    if ((action === 'delegate' || action === 'voteDelegate') && !isKeepingCurrentVote) {
        const dRep = getConfirmedVoteDrep(confirmedOption);

        if (dRep === null) {
            return null;
        }

        certificates.push(...getVotingCertificates(stakingPath, dRep));
    }

    if (action === 'deregister') {
        certificates.push({
            type: PROTO.CardanoCertificateType.STAKE_DEREGISTRATION,
            path: stakingPath,
        });
    }

    const isDeregisterWithRewards = action === 'deregister' && new BigNumber(rewardsAmount).gt(0);

    const withdrawals =
        action === 'withdrawal' || isDeregisterWithRewards
            ? [
                  {
                      amount: rewardsAmount,
                      path: stakingPath,
                      stakeAddress,
                  },
              ]
            : [];

    if (certificates.length === 0 && withdrawals.length === 0) {
        return null;
    }

    const response = await TrezorConnect.cardanoComposeTransaction({
        account: {
            descriptor: account.descriptor,
            utxo: account.utxo,
        },
        certificates,
        withdrawals,
        changeAddress,
        addressParameters,
        testnet: isTestnet(account.symbol),
        protocolParameters,
    });

    if (!response.success) throw new CardanoComposeError(response.error.code);

    return { txPlan: response.payload[0], certificates, withdrawals, selectedPool };
};

const getTransactionData = (
    formValues: StakeFormState,
    params: Omit<PrepareTxPlanParams, 'action'>,
) => {
    const { stakeType } = formValues;

    if (params.account.networkType !== 'cardano') {
        return;
    }

    if (stakeType === 'stake') {
        return prepareTxPlan({ ...params, action: 'delegate' });
    }

    if (stakeType === 'unstake') {
        return prepareTxPlan({ ...params, action: 'deregister' });
    }

    if (stakeType === 'claim') {
        return prepareTxPlan({ ...params, action: 'withdrawal' });
    }

    if (stakeType === 'change-delegate') {
        return prepareTxPlan({ ...params, action: 'voteDelegate' });
    }
};

const calculateOutputAmount = (account: Account, stakeType: StakeType, totalSpent?: string) => {
    let amount;

    switch (stakeType) {
        case 'stake':
        case 'unstake':
            amount = new BigNumber(account.availableBalance ?? '0').minus(totalSpent ?? '0');
            break;
        case 'claim':
            amount = new BigNumber(account.balance ?? '0').minus(account.availableBalance ?? '0');
            break;
        default:
            return '0';
    }

    return subunitsToUnits({
        value: asAmountSubunit(amount),
        symbol: account.symbol,
    }).toString();
};

const getComposeErrorLevels = (
    composeError: string,
    symbol: NetworkSymbol,
    predefinedLevels: FeeLevel[],
): PrecomposedLevels => {
    const errorLevel: PrecomposedTransactionError =
        composeError === 'UTXO_BALANCE_INSUFFICIENT'
            ? {
                  type: 'error',
                  error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                  errorMessage: {
                      id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                      values: { networkDisplaySymbol: getNetworkDisplaySymbol(symbol) },
                  },
              }
            : {
                  type: 'error',
                  error: 'TR_GENERIC_ERROR_TITLE',
                  errorMessage: { id: 'TR_GENERIC_ERROR_TITLE' },
              };

    return Object.fromEntries(predefinedLevels.map(level => [level.label, errorLevel]));
};

export type ComposeTransactionThunkState = StakeRootState & BlockchainRootState & StakingRootState;

export type ComposeTransactionThunkDeps = WithServices<QueryClientDep>;

export const composeTransactionThunk =
    (formValues: StakeFormState, formState: ComposeActionContext) =>
    async (
        _: Dispatch<UnknownAction>,
        getState: () => ComposeTransactionThunkState,
        extra: ComposeTransactionThunkDeps,
    ) => {
        const { account } = formState;

        const cardanoPools = getCachedCardanoPools(
            getState(),
            extra.services.queryClient,
            account.symbol,
        );

        const votingDelegation = selectStakeVotingDelegation(getState());
        const protocolParameters = selectCardanoProtocolParameters(getState(), account.symbol);

        const txData = await getTransactionData(formValues, {
            account,
            cardanoPools,
            votingDelegation,
            protocolParameters,
        });
        const { txPlan } = txData || {};

        const { feeInfo } = formState;
        if (!feeInfo) return;

        const { levels } = feeInfo;
        const predefinedLevels = levels.filter(l => l.label !== 'custom');
        if (formValues.selectedFee === 'custom') {
            predefinedLevels.push({
                label: 'custom',
                feePerUnit: formValues.feePerUnit,
                feeLimit: formValues.feeLimit,
                blocks: -1,
            });
        }

        if (txPlan?.type === 'error') {
            return getComposeErrorLevels(txPlan.error, account.symbol, predefinedLevels);
        }

        if (txPlan?.type !== 'final') return;

        const amountAda = calculateOutputAmount(account, formValues.stakeType, txPlan?.totalSpent);

        const firstOutput = formValues.outputs[0];
        if (!firstOutput) return;

        const outputExtended = {
            ...firstOutput,
            amount: amountAda,
        };

        const formValuesExtended: StakeFormState = {
            ...formValues,
            cryptoInput: amountAda,
            outputs: [outputExtended],
        };

        const estimatedFee =
            txData?.txPlan?.type === 'final'
                ? {
                      success: true,
                      payload: {
                          feePerTx: txData.txPlan.fee,
                          feePerUnit: '',
                          feeLimit: '',
                      },
                  }
                : undefined;

        return composeStakingTransaction(
            formValuesExtended,
            formState,
            predefinedLevels,
            calculateTransaction,
            estimatedFee,
            undefined,
        );
    };

// Report the pool from the certificate that was actually signed, not a later
// recomputation — a divergence from the account pool must stay observable.
const getPoolDelegation = (
    stakeType: StakeType,
    account: Account,
    selectedPool: ReturnType<typeof selectBestCardanoPool>,
    cardanoPools: AdaPools['pools'],
): StakingCardanoPoolDelegationPayload | undefined => {
    if (stakeType !== 'stake') return undefined;

    const fromPool = getCardanoAccountPoolId(account);

    return {
        fromPool: fromPool ? (EVERSTAKE_POOL_NAMES[fromPool] ?? fromPool) : undefined,
        toPool: EVERSTAKE_POOL_NAMES[selectedPool.bech32] ?? selectedPool.bech32,
        toPoolSaturation: cardanoPools.find(pool => pool.id === selectedPool.bech32)?.saturation,
        poolsDataAvailable: cardanoPools.length > 0,
        isEverstakeToEverstake:
            fromPool !== null &&
            fromPool !== selectedPool.bech32 &&
            isCardanoStakedWithEverstake(account, cardanoPools),
    };
};

type SignTransactionThunkState = DeviceRootState &
    StakeRootState &
    BlockchainRootState &
    StakingRootState;

type SignTransactionThunkDeps = WithServices<DesktopAnalyticsDep & QueryClientDep>;

type SignTransactionThunkParams = {
    device: TrezorDevice;
    account: Account;
    formValues: StakeFormState;
    transactionInfo: PrecomposedTransactionFinal;
};

export const signTransactionThunk =
    ({ account, device, formValues, transactionInfo }: SignTransactionThunkParams) =>
    async (
        dispatch: Dispatch<UnknownAction>,
        getState: () => SignTransactionThunkState,
        extra: SignTransactionThunkDeps,
    ) => {
        if (transactionInfo?.type !== 'final') {
            return;
        }

        if (account.networkType !== 'cardano') {
            return;
        }

        const cardanoPools = getCachedCardanoPools(
            getState(),
            extra.services.queryClient,
            account.symbol,
        );

        const votingDelegation = selectStakeVotingDelegation(getState());
        const protocolParameters = selectCardanoProtocolParameters(getState(), account.symbol);

        const txData = await getTransactionData(formValues, {
            account,
            cardanoPools,
            votingDelegation,
            protocolParameters,
        });

        if (!txData) {
            dispatch(
                notificationsActions.addToast({
                    type: 'sign-tx-error',
                    error: 'Unknown stake action',
                }),
            );

            return;
        }

        const { txPlan, certificates, withdrawals, selectedPool } = txData;

        if (!txPlan || txPlan.type === 'nonfinal') return;

        if (txPlan.type === 'error') {
            dispatch(
                notificationsActions.addToast({
                    type: 'sign-tx-error',
                    error: txPlan.error,
                }),
            );

            return;
        }

        const signingDevice = selectAccountSigningDevice(
            getState(),
            account.deviceState,
            device.path,
        );
        if (!signingDevice) {
            dispatch(
                notificationsActions.addToast({
                    type: 'sign-tx-error',
                    error: ERRORS.ERROR_CODES.Device_NotFound,
                }),
            );

            return;
        }

        const signedTx = await TrezorConnect.cardanoSignTransaction({
            signingMode: PROTO.CardanoTxSigningMode.ORDINARY_TRANSACTION,
            device: signingDevice,
            inputs: txPlan.inputs,
            outputs: txPlan.outputs,
            unsignedTx: txPlan.unsignedTx,
            testnet: isTestnet(account.symbol),
            fee: txPlan.fee,
            protocolMagic: getProtocolMagic(account.symbol),
            networkId: getNetworkId(),
            derivationType: getDerivationType(account.accountType),
            tagCborSets: true,
            ttl: txPlan.ttl?.toString(),
            ...(certificates.length > 0 ? { certificates } : {}),
            ...(withdrawals.length > 0 ? { withdrawals } : {}),
        });

        if (!signedTx.success) {
            if (isEarnSigningCancelled(signedTx.error)) {
                extra.services.analytics.report({
                    type: events.transactionCancelEvent.name,
                    payload: {
                        txType: 'stake',
                        networkSymbol: account.symbol,
                        stage: 'signing',
                    },
                });
            }

            // catch manual error from TransactionReviewModal
            if (signedTx.error.message === 'tx-cancelled') {
                return;
            }

            if (signedTx.error.message !== 'tx-timeout') {
                dispatch(
                    notificationsActions.addToast({
                        type: 'sign-tx-error',
                        error: signedTx.error.message,
                    }),
                );
            }

            return signedTx;
        }

        return {
            serializedTx: signedTx.payload.serializedTx,
            poolDelegation: getPoolDelegation(
                formValues.stakeType,
                account,
                selectedPool,
                cardanoPools,
            ),
        };
    };
