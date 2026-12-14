import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    type StakingAccount,
    StakingAdapterError,
    type StakingFeeLevel,
    type StakingStepOutput,
} from '@suite-common/earn-staking-common';
import type { PrecomposedTransactionCardano } from '@trezor/connect-common';
import { asCoinSymbol } from '@trezor/connect-common';
import { CARDANO_TX_VALIDITY_MS } from '@trezor/network-cardano/constants';
import { getAddressParameters, networkConfigBySymbol } from '@trezor/network-cardano-suite-common';
import { COMMON_PRECOMPOSE_ERRORS } from '@trezor/network-module-suite-common-types';
import type { NetworkSymbol } from '@trezor/network-module-types';
import { getOwnValue } from '@trezor/utils';

import {
    type CardanoKitDeps,
    type CardanoStakingRequest,
    type CardanoUnsignedTx,
    cardanoUnsignedTxSchema,
} from './types';
import { getInsufficientBalanceFeeLevel } from '../feeLevels';

const GENERIC_ERROR_MESSAGE_ID = 'TR_GENERIC_ERROR_TITLE';

const getCardanoNetworkConfig = (networkSymbol: NetworkSymbol) => {
    const config = getOwnValue(networkConfigBySymbol, networkSymbol);

    if (config === undefined) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.unsupportedNetwork);
    }

    return config;
};

export const isCardanoTestnet = (networkSymbol: NetworkSymbol): boolean =>
    getCardanoNetworkConfig(networkSymbol).testnet;

const getCardanoDisplaySymbol = (networkSymbol: NetworkSymbol): string =>
    getCardanoNetworkConfig(networkSymbol).displaySymbol;

export const getCardanoPlanErrorCode = (error: string): string => {
    switch (error) {
        case 'UTXO_BALANCE_INSUFFICIENT':
            return COMMON_PRECOMPOSE_ERRORS.AMOUNT_NOT_ENOUGH_CURRENCY_FEE;
        case 'UTXO_VALUE_TOO_SMALL':
            return error;
        default:
            return STAKING_PRODUCT_ERROR_CODES.composeFailed;
    }
};

type ChangeAddress = { address: string; transfers: number };

const getUnusedChangeAddress = <TAddress extends ChangeAddress>(
    changeAddresses: readonly TAddress[],
): TAddress | undefined =>
    changeAddresses.find(address => !address.transfers) ?? changeAddresses.at(-1);

export type ComposeCardanoPlanParams = {
    account: StakingAccount;
    request: CardanoStakingRequest;
};

// The coin selection runs in Connect on the protocol parameters the backend reports now. Without
// them Connect would price on its compiled-in defaults, which may no longer hold, so it waits.
export const composeCardanoPlan = async (
    { account, request }: ComposeCardanoPlanParams,
    deps: CardanoKitDeps,
): Promise<PrecomposedTransactionCardano> => {
    const changeAddress = getUnusedChangeAddress(account.addresses?.change ?? []);

    if (changeAddress === undefined || account.utxo === undefined) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.accountNotReady);
    }

    const info = await deps.getTrezorBlockchain().getInfo({ coin: asCoinSymbol(account.symbol) });

    if (!info.success || info.payload.cardanoProtocolParameters === undefined) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.backendUnavailable);
    }

    const response = await deps.getTrezorConnect().cardanoComposeTransaction({
        account: { descriptor: account.descriptor, utxo: account.utxo },
        certificates: [...request.certificates],
        withdrawals: [...request.withdrawals],
        changeAddress,
        addressParameters: getAddressParameters(account, changeAddress.path),
        testnet: isCardanoTestnet(account.symbol),
        protocolParameters: info.payload.cardanoProtocolParameters,
    });

    if (!response.success) {
        throw new StakingAdapterError(
            response.error.code ?? STAKING_PRODUCT_ERROR_CODES.composeFailed,
        );
    }

    const [plan] = response.payload;

    if (plan === undefined) {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.composeFailed);
    }

    // The coin selection folds a change below the minimum UTXO into the fee, and a staking request
    // has no output of its own, so a plan without one would spend the whole balance on the fee.
    if (plan.type === 'final' && plan.outputs.length === 0) {
        return { type: 'error', error: 'UTXO_BALANCE_INSUFFICIENT' };
    }

    return plan;
};

const toErrorLevel = (
    plan: Exclude<PrecomposedTransactionCardano, { type: 'final' }>,
    networkSymbol: NetworkSymbol,
): StakingFeeLevel => {
    const error =
        plan.type === 'error'
            ? getCardanoPlanErrorCode(plan.error)
            : STAKING_PRODUCT_ERROR_CODES.planNotFinal;

    if (error === COMMON_PRECOMPOSE_ERRORS.AMOUNT_NOT_ENOUGH_CURRENCY_FEE) {
        return getInsufficientBalanceFeeLevel({
            networkDisplaySymbol: getCardanoDisplaySymbol(networkSymbol),
        });
    }

    return { type: 'error', error, errorMessage: { id: GENERIC_ERROR_MESSAGE_ID } };
};

export type GetCardanoStepOutputs = (
    plan: CardanoUnsignedTx['plan'],
) => readonly StakingStepOutput[];

export type ComposeCardanoTransactionParams = ComposeCardanoPlanParams & {
    getOutputs: GetCardanoStepOutputs;
};

export const composeCardanoTransaction = async (
    { account, request, getOutputs }: ComposeCardanoTransactionParams,
    deps: CardanoKitDeps,
): Promise<ComposedStakingStep> => {
    const plan = await composeCardanoPlan({ account, request }, deps);

    if (plan.type !== 'final') {
        const feeLevels = { normal: toErrorLevel(plan, account.symbol) };

        return { feeLevels, outputs: [], unsignedTx: null, validityMs: null };
    }

    const unsignedTx: CardanoUnsignedTx = cardanoUnsignedTxSchema.parse({
        request,
        plan: { fee: plan.fee, totalSpent: plan.totalSpent },
    });

    const level: StakingFeeLevel = {
        type: 'final',
        fee: unsignedTx.plan.fee,
        totalSpent: unsignedTx.plan.totalSpent,
        feePerUnit: null,
        feeLimit: null,
        max: null,
        extras: {},
    };

    return {
        feeLevels: { normal: level },
        outputs: getOutputs(unsignedTx.plan),
        unsignedTx,
        validityMs: CARDANO_TX_VALIDITY_MS,
    };
};
