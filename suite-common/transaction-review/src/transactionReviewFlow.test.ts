import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getTransactionReviewFlow } from './transactionReviewFlow';

const SPENDER = '9ea3721b5bf3b64b4418c38b603154d2d597fae3';
// approve(address,uint256) of 1000 units.
const APPROVE_DATA = `0x095ea7b3${SPENDER.padStart(64, '0')}${(1000).toString(16).padStart(64, '0')}`;

const precomposedTx: PrecomposedTransactionFinal = {
    type: 'final',
    fee: '1000',
    feePerByte: '1',
    totalSpent: '101000',
    bytes: 0,
    inputs: [],
    outputs: [{ address: 'address', amount: '100000' }],
    outputsPermutation: [0],
};

const precomposedForm: FormState = {
    outputs: [],
    feePerUnit: '1',
    feeLimit: '21000',
    options: [],
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
};

type GetKindParams = {
    symbol: string;
    form?: Partial<FormState>;
    device?: TrezorDevice;
};

const getKind = ({ symbol, form, device = mockSuiteDevice() }: GetKindParams) =>
    getTransactionReviewFlow({
        account: mockWalletAccount({ symbol: asNetworkSymbol(symbol) }),
        device,
        precomposedTx,
        precomposedForm: { ...precomposedForm, ...form },
    }).kind;

describe('getTransactionReviewFlow', () => {
    it('reviews a transaction no flow composed as a payment', () => {
        expect(getKind({ symbol: 'btc' })).toBe('payment');
        expect(getKind({ symbol: 'eth' })).toBe('payment');
    });

    it('reviews an approval as one only on a device that has the approval screens', () => {
        const form = { transactionData: APPROVE_DATA };
        const deviceWithoutApproval = mockSuiteDevice({
            unavailableCapabilities: { evmApproval: 'update-required' },
        });

        expect(getKind({ symbol: 'eth', form })).toBe('approval');
        expect(getKind({ symbol: 'eth', form, device: deviceWithoutApproval })).toBe('payment');
    });

    it('reviews Tron staking for a resource apart from the other Tron transactions', () => {
        expect(
            getKind({
                symbol: 'trx',
                form: { tronStaking: { kind: 'freeze', resource: 'energy' } },
            }),
        ).toBe('tronResource');
        expect(getKind({ symbol: 'trx', form: { tronStaking: { kind: 'withdraw' } } })).toBe(
            'payment',
        );
    });
});
