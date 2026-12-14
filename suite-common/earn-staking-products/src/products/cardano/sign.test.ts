import { STAKING_PRODUCT_ERROR_CODES } from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingPlan,
    mockStakingRunOnDevice,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import {
    type CardanoStakingScenario,
    MOCK_CARDANO_EVERSTAKE_POOL,
    mockCardanoStakingAccount,
} from '@suite-common/wallet-types/mocks';
import type { TrezorBlockchainApi } from '@trezor/blockchain-core';
import type { TrezorConnectCoreMethods } from '@trezor/connect-common';
import { createMockDeps, mock, mockNotExpected } from '@trezor/dependency-injection';
import { CARDANO_ALWAYS_ABSTAIN_DREP_ID } from '@trezor/network-cardano-suite-common';
import { err } from '@trezor/type-utils';

import { getCardanoStakingRequest } from './compose';
import { signCardanoStep } from './sign';
import { type CardanoStepPayload } from './types';
import { type CardanoKitDeps, cardanoUnsignedTxSchema } from '../../kits/cardano/types';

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

const toComposedStep = (scenario: CardanoStakingScenario, payload: CardanoStepPayload) =>
    mockComposedStakingStep({
        unsignedTx: cardanoUnsignedTxSchema.parse({
            request: getCardanoStakingRequest({ account: mockAccount(scenario), payload }),
            plan: { fee: '175005', totalSpent: '175005' },
        }),
    });

// The backend is offline, so a step that reaches the kit stops at its getInfo, before the device.
const createDeps = () => {
    const blockchain = {
        getInfo: mock<TrezorBlockchainApi['getInfo']>(() =>
            Promise.resolve(err({ code: 'Failure_UnknownCode', message: 'offline' })),
        ),
        pushTransaction: mockNotExpected<TrezorBlockchainApi['pushTransaction']>('pushTransaction'),
    };
    const connect: Pick<
        TrezorConnectCoreMethods,
        'cardanoComposeTransaction' | 'cardanoSignTransaction'
    > = {
        cardanoComposeTransaction: mockNotExpected<
            TrezorConnectCoreMethods['cardanoComposeTransaction']
        >('cardanoComposeTransaction'),
        cardanoSignTransaction: jest.fn(),
    };

    return {
        ...createMockDeps<CardanoKitDeps>({
            getTrezorBlockchain: () => blockchain,
            getTrezorConnect: () => connect,
        }),
        blockchain,
    };
};

type SignParams = {
    payload: CardanoStepPayload;
    composedOn: CardanoStakingScenario;
    signedOn: CardanoStakingScenario;
};

const sign = ({ payload, composedOn, signedOn }: SignParams, deps = createDeps()) =>
    signCardanoStep(
        {
            account: mockAccount(signedOn),
            plan: mockStakingPlan(),
            step: mockStakingStep({ payload }),
            transactions: [],
            productInfo: null,
            composedStep: toComposedStep(composedOn, payload),
            feeLevel: 'normal',
            reportDetails: () => {},
            getAccount: () => mockAccount(signedOn),
            getTransactions: () => [],
            runOnDevice: mockStakingRunOnDevice(),
        },
        deps,
    );

const delegate: CardanoStepPayload = {
    kind: 'delegate',
    register: true,
    poolId: MOCK_CARDANO_EVERSTAKE_POOL,
    drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID,
};

describe('signCardanoStep', () => {
    it.each<[string, SignParams]>([
        [
            'a claim of rewards that changed',
            { payload: { kind: 'claim' }, composedOn: 'everstake', signedOn: 'everstakeOtherPool' },
        ],
        [
            'a claim whose key lost its vote',
            {
                payload: { kind: 'claim' },
                composedOn: 'everstake',
                signedOn: 'everstakeMissingDrep',
            },
        ],
        [
            'a deregistration of a key deregistered meanwhile',
            { payload: { kind: 'deregister' }, composedOn: 'everstake', signedOn: 'notDelegated' },
        ],
        [
            'a registering delegation of a key registered meanwhile',
            { payload: delegate, composedOn: 'notDelegated', signedOn: 'everstake' },
        ],
        [
            'a delegation keeping a vote the key no longer has',
            {
                payload: { ...delegate, register: false, drepId: null },
                composedOn: 'everstake',
                signedOn: 'everstakeMissingDrep',
            },
        ],
        [
            'a vote of a key deregistered meanwhile',
            {
                payload: { kind: 'vote', drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID },
                composedOn: 'everstake',
                signedOn: 'notDelegated',
            },
        ],
    ])('composes %s again before the backend or the device', async (_name, params) => {
        const deps = createDeps();

        await expect(sign(params, deps)).rejects.toMatchObject({
            code: STAKING_PRODUCT_ERROR_CODES.composedStepStale,
            isAccountStale: true,
        });
        expect(deps.blockchain.getInfo).not.toHaveBeenCalled();
    });

    it('passes a step the account still allows on to the kit', async () => {
        const deps = createDeps();

        await expect(
            sign(
                { payload: { kind: 'claim' }, composedOn: 'everstake', signedOn: 'everstake' },
                deps,
            ),
        ).rejects.toMatchObject({ code: STAKING_PRODUCT_ERROR_CODES.backendUnavailable });
        expect(deps.blockchain.getInfo).toHaveBeenCalled();
    });
});
