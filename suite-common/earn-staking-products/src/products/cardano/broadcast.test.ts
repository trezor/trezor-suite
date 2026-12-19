import {
    STAKING_PRODUCT_ERROR_CODES,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingPlan,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import {
    type CardanoStakingScenario,
    MOCK_CARDANO_EVERSTAKE_POOL,
    mockCardanoStakingAccount,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { CARDANO_ALWAYS_ABSTAIN_DREP_ID } from '@trezor/network-cardano-suite-common';
import { ok } from '@trezor/type-utils';

import { broadcastCardanoStep } from './broadcast';
import { getCardanoStakingRequest } from './compose';
import type { CardanoStepPayload } from './types';
import { type CardanoKitBlockchainDep, cardanoUnsignedTxSchema } from '../../kits/cardano/types';

const CHANGE_ADDRESS = {
    address: 'addr1q8u30j2rchange',
    path: "m/1852'/1815'/0'/1/0",
    transfers: 0,
    balance: '0',
    sent: '0',
    received: '0',
};

const mockAccount = (scenario: CardanoStakingScenario) =>
    mockCardanoStakingAccount(scenario, {
        addresses: { used: [], unused: [], change: [CHANGE_ADDRESS] },
        utxo: [],
    });

// The account the payload was planned on: a registering delegation on an unregistered key.
const getPlannedScenario = (payload: CardanoStepPayload): CardanoStakingScenario =>
    payload.kind === 'delegate' && payload.register ? 'notDelegated' : 'everstake';

const toComposedStep = (payload: CardanoStepPayload) =>
    mockComposedStakingStep({
        unsignedTx: cardanoUnsignedTxSchema.parse({
            request: getCardanoStakingRequest({
                account: mockAccount(getPlannedScenario(payload)),
                payload,
            }),
            plan: { fee: '171969', totalSpent: '171969' },
        }),
    });

const signedStep = mockSignedStakingStep({
    signedPayload: {
        txid: 'cardanoTxid',
        fee: '171969',
        deposit: null,
        withdrawal: null,
        vin: [],
        vout: [
            {
                n: 0,
                addresses: [CHANGE_ADDRESS.address],
                isAddress: true,
                value: '99828031',
                isAccountOwned: true,
            },
        ],
    },
});

const createDeps = () => {
    const blockchain = {
        getInfo: mockNotExpected<TrezorBlockchainApi['getInfo']>('getInfo'),
        pushTransaction: mock<TrezorBlockchainApi['pushTransaction']>(() =>
            Promise.resolve(ok({ txid: 'cardanoTxid' })),
        ),
    };

    return {
        ...createMockDeps<CardanoKitBlockchainDep>({ getTrezorBlockchain: () => blockchain }),
        blockchain,
    };
};

const broadcast = (
    payload: CardanoStepPayload,
    deps = createDeps(),
    scenario = getPlannedScenario(payload),
) =>
    broadcastCardanoStep(
        {
            account: mockAccount(scenario),
            plan: mockStakingPlan(),
            step: mockStakingStep({ payload }),
            transactions: [],
            productInfo: null,
            composedStep: toComposedStep(payload),
            feeLevel: 'normal',
            signedStep,
            isMevProtectionEnabled: true,
        },
        deps,
    );

const delegate: CardanoStepPayload = {
    kind: 'delegate',
    register: true,
    poolId: MOCK_CARDANO_EVERSTAKE_POOL,
    drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID,
};

describe('broadcastCardanoStep', () => {
    it.each([
        ['a registering delegation', delegate, 'stake_registration'],
        ['a delegation of a registered key', { ...delegate, register: false }, 'stake_delegation'],
        ['a deregistration', { kind: 'deregister' }, 'stake_deregistration'],
        ['a claim', { kind: 'claim' }, 'withdrawal'],
        [
            'a vote',
            { kind: 'vote', drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID },
            'governance_delegation',
        ],
    ] satisfies [string, CardanoStepPayload, string][])(
        'names the placeholder of %s by its subtype',
        async (_name, payload, subtype) => {
            await expect(broadcast(payload)).resolves.toMatchObject({
                txid: 'cardanoTxid',
                pendingTransaction: {
                    type: 'self',
                    amount: stakingAmountSchema.parse('171969'),
                    cardanoSpecific: { subtype },
                },
            });
        },
    );

    it('pushes no claim whose rewards changed since it was signed, so the step composes again', async () => {
        const deps = createDeps();

        await expect(
            broadcast({ kind: 'claim' }, deps, 'everstakeOtherPool'),
        ).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.composedStepStale,
            isAccountStale: true,
        });
        expect(deps.blockchain.pushTransaction).not.toHaveBeenCalled();
    });
});
