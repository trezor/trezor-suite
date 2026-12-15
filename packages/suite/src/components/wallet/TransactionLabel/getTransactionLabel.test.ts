import { TRANSACTION_DISPLAY_KINDS, type TransactionDisplayKind } from '@suite-common/wallet-core';

import { type GetTransactionLabelParams, getTransactionLabel } from './getTransactionLabel';

const getLabel = (
    display: GetTransactionLabelParams['display'],
    params: Partial<Omit<GetTransactionLabelParams, 'display'>> = {},
) => getTransactionLabel({ display, transaction: {}, isPending: false, ...params });

describe(getTransactionLabel.name, () => {
    it.each<[TransactionDisplayKind, string, string]>([
        ['received', 'TR_TX_LABEL_RECEIVED', 'TR_TX_LABEL_RECEIVING'],
        ['sent', 'TR_TX_LABEL_SENT', 'TR_TX_LABEL_SENDING'],
        ['sentToSelf', 'TR_TX_LABEL_SENT_TO_SELF', 'TR_TX_LABEL_SENDING_TO_SELF'],
        ['cancelled', 'TR_TX_LABEL_CANCELLED', 'TR_TX_LABEL_CANCELLING'],
        ['swap', 'TR_TX_LABEL_SWAPPED', 'TR_TX_LABEL_SWAPPING'],
        ['wrap', 'TR_TX_LABEL_WRAPPED', 'TR_TX_LABEL_WRAPPING'],
        ['unwrap', 'TR_TX_LABEL_UNWRAPPED', 'TR_TX_LABEL_UNWRAPPING'],
        ['stake', 'TR_TX_LABEL_STAKED', 'TR_TX_LABEL_STAKING'],
        ['unstake', 'TR_TX_LABEL_UNSTAKED', 'TR_TX_LABEL_UNSTAKING'],
        ['claim', 'TR_TX_LABEL_CLAIMED', 'TR_TX_LABEL_CLAIMING'],
        ['vote', 'TR_TX_LABEL_DELEGATED_VOTE', 'TR_TX_LABEL_DELEGATING_VOTE'],
        ['approve', 'TR_TX_LABEL_APPROVED', 'TR_TX_LABEL_APPROVING'],
        ['revoke', 'TR_TX_LABEL_REVOKED', 'TR_TX_LABEL_REVOKING'],
        ['contractCall', 'TR_TX_LABEL_CONTRACT_CALL', 'TR_TX_LABEL_CONTRACT_CALL'],
        ['contractDeployment', 'TR_TX_LABEL_DEPLOYED_CONTRACT', 'TR_TX_LABEL_DEPLOYING_CONTRACT'],
        ['coinjoin', 'TR_TX_LABEL_COINJOIN', 'TR_TX_LABEL_COINJOIN'],
        ['unknown', 'TR_TX_LABEL_UNKNOWN', 'TR_TX_LABEL_UNKNOWN_PENDING'],
        ['failed', 'TR_TX_LABEL_FAILED', 'TR_TX_LABEL_FAILED'],
    ])(
        'labels %s with a verb once confirmed and its -ing form while pending',
        (kind, confirmed, pending) => {
            expect(getLabel({ kind })).toEqual({ id: confirmed });
            expect(getLabel({ kind }, { isPending: true })).toEqual({ id: pending });
        },
    );

    it('has a label for every kind the classifier knows', () => {
        TRANSACTION_DISPLAY_KINDS.forEach(kind => {
            expect(getLabel({ kind }).id).toEqual(expect.any(String));
        });
    });

    it('keeps the name of a Stellar ledger operation, pending or not', () => {
        const display = { kind: 'stellarOperation', stellarOperationLabel: 'setOptions' } as const;

        expect(getLabel(display)).toEqual({ id: 'TR_STELLAR_TX_SET_OPTIONS' });
        expect(getLabel(display, { isPending: true })).toEqual({ id: 'TR_STELLAR_TX_SET_OPTIONS' });
    });

    it.each([
        [false, 'TR_STELLAR_TRUSTLINE_ADDED'],
        [true, 'TR_STELLAR_TRUSTLINE_REMOVED'],
    ])('names the asset of a Stellar trustline change (removal: %s)', (isRemoval, id) => {
        expect(
            getLabel(
                { kind: 'stellarOperation' },
                {
                    transaction: {
                        stellarSpecific: {
                            feeSource: 'GFEESOURCE',
                            operationType: 'changeTrust',
                            changeTrust: { assetCode: 'USDC', isRemoval },
                        },
                    },
                },
            ),
        ).toEqual({ id, assetCode: 'USDC' });
    });

    it('counts the votes of a Tron vote and keeps the generic label for other votes', () => {
        expect(getLabel({ kind: 'vote', tronVotes: '42' })).toEqual({
            id: 'TR_TRON_TX_VOTED_VOTES',
            votes: '42',
        });
        expect(getLabel({ kind: 'vote' })).toEqual({ id: 'TR_TX_LABEL_DELEGATED_VOTE' });
    });

    it.each([
        ['AccountCreateContract', 'TR_TRON_TX_CREATE_ACCOUNT'],
        ['AccountUpdateContract', 'TR_TRON_TX_UPDATE_ACCOUNT'],
        ['DelegateResourceContract', 'TR_TRON_TX_DELEGATE_RESOURCE'],
        ['UnDelegateResourceContract', 'TR_TRON_TX_UNDELEGATE_RESOURCE'],
    ])('keeps the name of the Tron contract type %s', (tronContractType, id) => {
        expect(getLabel({ kind: 'contractCall', tronContractType })).toEqual({ id });
    });

    it('never shows the raw type of a Tron contract without a name of its own', () => {
        expect(
            getLabel({ kind: 'contractCall', tronContractType: 'TriggerSmartContract' }),
        ).toEqual({ id: 'TR_TX_LABEL_CONTRACT_CALL' });
        // Freezing is staking, so the type must not override the label of its kind.
        expect(getLabel({ kind: 'stake', tronContractType: 'FreezeBalanceV2Contract' })).toEqual({
            id: 'TR_TX_LABEL_STAKED',
        });
    });
});
