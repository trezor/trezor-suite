import {
    type ComposedStakingStep,
    STAKING_PRODUCT_ERROR_CODES,
    STAKING_SIGNING_ERROR_CODES,
    type SignStepParams,
    type SignedStakingStep,
    type StakingAccount,
    StakingAdapterError,
    getStakingSigningErrorCode,
} from '@suite-common/earn-staking-common';
import type { PrecomposedTransactionFinalCardano } from '@trezor/connect-common';
import {
    getDerivationType,
    getNetworkId,
    getProtocolMagic,
} from '@trezor/network-cardano-suite-common';
import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { BigNumber } from '@trezor/utils';

import { composeCardanoPlan, getCardanoPlanErrorCode, isCardanoTestnet } from './compose';
import {
    type CardanoKitDeps,
    type CardanoPlanOutput,
    type CardanoSignedPayload,
    type CardanoStakingRequest,
    type CardanoVinVout,
    cardanoComposedPlanSchema,
    cardanoSignedPayloadSchema,
    parseCardanoUnsignedTx,
} from './types';
import { toStakingAmount } from '../../utils/stakingAmounts';

type ToCardanoSignedPayloadParams = {
    account: StakingAccount;
    request: CardanoStakingRequest;
    plan: PrecomposedTransactionFinalCardano;
    txid: string;
};

const toCardanoSignedPayload = ({
    account,
    request,
    plan,
    txid,
}: ToCardanoSignedPayloadParams): CardanoSignedPayload => {
    const { fee, inputs, outputs } = cardanoComposedPlanSchema.parse({
        fee: plan.fee,
        totalSpent: plan.totalSpent,
        inputs: plan.inputs,
        outputs: plan.outputs,
    });

    const accountAddresses = account.addresses
        ? [...account.addresses.used, ...account.addresses.unused, ...account.addresses.change]
        : [];
    const addressByPath = new Map(accountAddresses.map(({ path, address }) => [path, address]));
    const ownAddresses = new Set(addressByPath.values());
    const utxoByOutpoint = new Map(
        (account.utxo ?? [])
            .filter(utxo => (utxo.cardanoSpecific?.unit ?? 'lovelace') === 'lovelace')
            .map(utxo => [`${utxo.txid}:${utxo.vout}`, utxo]),
    );

    const toVinVout = (n: number, address: string, value: string): CardanoVinVout => ({
        n,
        addresses: [address],
        isAddress: true,
        value: toStakingAmount(new BigNumber(value)),
        // Blockfrost leaves the flag out for foreign addresses instead of setting it to false.
        ...(ownAddresses.has(address) ? { isAccountOwned: true } : {}),
    });

    const vin = inputs.flatMap(input => {
        const utxo = utxoByOutpoint.get(`${input.prev_hash}:${input.prev_index}`);

        if (utxo === undefined) return [];

        return [toVinVout(input.prev_index, utxo.address, utxo.amount)];
    });

    const getOutputAddress = (output: CardanoPlanOutput): string | undefined =>
        output.address ?? addressByPath.get(output.addressParameters?.path ?? '');

    const vout = outputs.flatMap((output, n) => {
        const address = getOutputAddress(output);

        if (address === undefined) return [];

        return [toVinVout(n, address, output.amount)];
    });

    const deposit = new BigNumber(plan.deposit ?? 0).abs();
    const withdrawal = request.withdrawals.reduce(
        (sum, { amount }) => sum.plus(amount),
        new BigNumber(0),
    );

    return cardanoSignedPayloadSchema.parse({
        txid,
        fee,
        deposit: deposit.isZero() ? null : toStakingAmount(deposit),
        withdrawal: withdrawal.isZero() ? null : toStakingAmount(withdrawal),
        vin,
        vout,
    });
};

export type SignCardanoTransactionParams = {
    account: StakingAccount;
    composedStep: ComposedStakingStep;
    runOnDevice: SignStepParams['runOnDevice'];
};

export const signCardanoTransaction = async (
    { account, composedStep, runOnDevice }: SignCardanoTransactionParams,
    deps: CardanoKitDeps,
): Promise<SignedStakingStep> => {
    const { request } = parseCardanoUnsignedTx(composedStep.unsignedTx);
    const plan = await composeCardanoPlan({ account, request }, deps);

    // The UTXOs no longer cover what the step composed, so it composes again on the account.
    if (plan.type === 'error' && plan.error === 'UTXO_BALANCE_INSUFFICIENT') {
        throw new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.insufficientBalance, {
            isAccountStale: true,
        });
    }

    if (plan.type === 'error') {
        throw new StakingAdapterError(getCardanoPlanErrorCode(plan.error));
    }

    if (plan.type === 'nonfinal') {
        throw new StakingAdapterError(STAKING_PRODUCT_ERROR_CODES.planNotFinal);
    }

    const { certificates, withdrawals } = request;

    const signed = await runOnDevice(({ device, chunkify, callId }) =>
        deps.getTrezorConnect().cardanoSignTransaction({
            signingMode: PROTO.CardanoTxSigningMode.ORDINARY_TRANSACTION,
            device,
            callId,
            inputs: plan.inputs,
            outputs: plan.outputs,
            unsignedTx: plan.unsignedTx,
            testnet: isCardanoTestnet(account.symbol),
            fee: plan.fee,
            protocolMagic: getProtocolMagic(account.symbol),
            networkId: getNetworkId(),
            derivationType: getDerivationType(account.accountType),
            tagCborSets: true,
            ttl: plan.ttl?.toString(),
            chunkify,
            ...(certificates.length > 0 ? { certificates: [...certificates] } : {}),
            ...(withdrawals.length > 0 ? { withdrawals: [...withdrawals] } : {}),
        }),
    );

    if (!signed.success) {
        throw new StakingAdapterError(
            getStakingSigningErrorCode({ error: signed.error.message, code: signed.error.code }),
        );
    }

    const signedStep: SignedStakingStep = {
        serializedTx: signed.payload.serializedTx,
        details: null,
    };

    try {
        const txid = signed.payload.hash;
        const signedPayload = toCardanoSignedPayload({ account, request, plan, txid });

        return { ...signedStep, signedPayload };
    } catch (error) {
        // Broadcast works without the payload; it only loses the placeholder and the check for
        // an already pushed transaction, so the signature is kept and only the reason is logged.
        const reason = error instanceof Error ? error.name : 'unknown error';
        console.warn(`Cardano signed payload unavailable: ${reason}`);

        return signedStep;
    }
};
