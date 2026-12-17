import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    type TransactionReviewForm,
    type TransactionReviewOutput,
} from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getTransactionReviewSubject } from './transactionReviewSubject';

const RECIPIENT = '0x9eA3721B5Bf3b64b4418c38B603154d2D597FAE3';
const ADDRESS_WORD = RECIPIENT.slice(2).toLowerCase().padStart(64, '0');
const AMOUNT_WORD = (1000).toString(16).padStart(64, '0');
// approve(address spender, uint256 amount).
const APPROVE_DATA = `0x095ea7b3${ADDRESS_WORD}${AMOUNT_WORD}`;

const precomposedTx: PrecomposedTransactionFinal = {
    type: 'final',
    fee: '1000',
    feePerByte: '20',
    feeLimit: '21000',
    totalSpent: '101000',
    bytes: 0,
    inputs: [],
    outputs: [{ address: RECIPIENT, amount: '100000' }],
    outputsPermutation: [0],
};

const paymentRows: TransactionReviewOutput[] = [
    { type: 'address', value: RECIPIENT },
    { type: 'amount', value: '100000' },
];

type GetSubjectParams = {
    tx?: Partial<PrecomposedTransactionFinal>;
    form?: TransactionReviewForm;
    rows?: TransactionReviewOutput[];
    ethereumNonce?: string;
};

const getSubject = ({ tx, form = {}, rows = paymentRows, ethereumNonce }: GetSubjectParams = {}) =>
    getTransactionReviewSubject({
        account: mockWalletAccount({ symbol: asNetworkSymbol('eth'), accountType: 'normal' }),
        device: mockSuiteDevice(),
        precomposedTx: { ...precomposedTx, ...tx },
        precomposedForm: form,
        ethereumNonce,
        afterSigning: 'broadcast',
        rows,
    });

describe('getTransactionReviewSubject', () => {
    it('describes a payment: its rows, that its address is verified first and that the device can step back', () => {
        const subject = getSubject();

        expect(subject.flow.kind).toBe('payment');
        expect(subject.rows).toBe(paymentRows);
        expect(subject.isAddressVerifiedFirst).toBe(true);
        expect(subject.canStepBack).toBe(true);
    });

    it('needs no more than the calldata to tell a contract call, which has no address prompt', () => {
        const subject = getSubject({
            form: { transactionData: APPROVE_DATA },
            rows: [{ type: 'contract', value: RECIPIENT }],
        });

        expect(subject.flow.kind).toBe('approval');
        expect(subject.isAddressVerifiedFirst).toBe(false);
        expect(subject.canStepBack).toBe(false);
        expect(subject.enteredRecipient).toBeUndefined();
    });

    it('takes the fee of the header from the transaction, as its network shows it', () => {
        const legacy = getSubject().fee;
        const eip1559 = getSubject({
            tx: { maxFeePerGas: '30', maxPriorityFeePerGas: '2' },
        }).fee;

        expect(legacy).toMatchObject({ rate: '20', limit: '21000', isEip1559: false });
        expect(legacy.maxPriorityFeePerGas).toBeUndefined();
        expect(eip1559).toMatchObject({ rate: '30', isEip1559: true, maxPriorityFeePerGas: '2' });
    });

    it('carries the nonce its source signs with and the fee limit the user entered', () => {
        expect(getSubject().fee).toMatchObject({
            ethereumNonce: undefined,
            enteredLimit: undefined,
        });
        expect(getSubject({ ethereumNonce: '7', form: { feeLimit: '30000' } }).fee).toMatchObject({
            ethereumNonce: '7',
            enteredLimit: '30000',
        });
    });

    it('keeps the name the user entered next to the address it resolved to', () => {
        const output = { address: 'name.eth', resolvedAddress: RECIPIENT };
        const subject = getSubject({
            form: {
                outputs: [
                    {
                        ...output,
                        type: 'payment',
                        amount: '1',
                        fiat: '',
                        currency: { value: 'usd', label: 'USD' },
                        token: null,
                        label: '',
                    },
                ],
            },
        });

        expect(subject.enteredRecipient).toEqual(output);
    });
});
