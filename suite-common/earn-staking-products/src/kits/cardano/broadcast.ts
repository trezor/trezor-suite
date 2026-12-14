import {
    type SignedStakingStep,
    type StakingAccount,
    type StakingBroadcastResult,
    type StakingPendingTransaction,
    type StakingTransaction,
} from '@suite-common/earn-staking-common';
import { BigNumber } from '@trezor/utils';

import {
    type CardanoKitBlockchainDep,
    type CardanoSignedPayload,
    type CardanoStakingSubtype,
    type CardanoVinVout,
    cardanoSignedPayloadSchema,
} from './types';
import { pushStakingTransaction } from '../pushStakingTransaction';

const sumValues = (items: readonly { value: string }[]): string =>
    items.reduce((sum, { value }) => sum.plus(value), new BigNumber(0)).toFixed();

export type BroadcastCardanoTransactionParams = {
    account: StakingAccount;
    signedStep: SignedStakingStep;
    transactions: readonly StakingTransaction[];
    isMevProtectionEnabled: boolean;
    subtype: CardanoStakingSubtype;
    /** Throws when the account no longer allows the signed transaction, before it is pushed. */
    assertStepCurrent: () => void;
};

const toVinVout = ({ addresses, ...vinVout }: CardanoVinVout) => ({
    ...vinVout,
    addresses: [...addresses],
});

const toCardanoPendingTransaction = (
    { fee, deposit, withdrawal, vin, vout }: CardanoSignedPayload,
    subtype: CardanoStakingSubtype,
): StakingPendingTransaction => ({
    type: 'self',
    amount: fee,
    fee,
    targets: [],
    tokens: [],
    internalTransfers: [],
    cardanoSpecific: {
        subtype,
        withdrawal: withdrawal ?? undefined,
        deposit: deposit ?? undefined,
    },
    details: {
        vin: vin.map(toVinVout),
        vout: vout.map(toVinVout),
        size: 0,
        totalInput: sumValues(vin),
        totalOutput: sumValues(vout),
    },
});

export const broadcastCardanoTransaction = async (
    params: BroadcastCardanoTransactionParams,
    deps: CardanoKitBlockchainDep,
): Promise<StakingBroadcastResult> => {
    const signedPayload = cardanoSignedPayloadSchema.safeParse(params.signedStep.signedPayload);

    if (
        signedPayload.success &&
        params.transactions.some(({ txid }) => txid === signedPayload.data.txid)
    ) {
        return { txid: signedPayload.data.txid, pendingTransaction: null };
    }

    params.assertStepCurrent();

    return await pushStakingTransaction(
        {
            account: params.account,
            serializedTx: params.signedStep.serializedTx,
            identity: undefined,
            isMevProtectionEnabled: params.isMevProtectionEnabled,
            getPendingTransaction: () =>
                signedPayload.success
                    ? toCardanoPendingTransaction(signedPayload.data, params.subtype)
                    : null,
        },
        deps,
    );
};
