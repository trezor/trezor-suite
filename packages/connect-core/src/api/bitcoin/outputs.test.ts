import type { PROTO } from '@trezor/connect-common';
import { networks } from '@trezor/utxo-lib';

import * as fixtures from './__fixtures__/outputs';
import { validatePaymentRequestIndexes, validateTrezorOutputs } from './outputs';

const depositOutput: PROTO.TxOutputType = {
    address: '1BitcoinEaterAddressDontSendf59kuE',
    amount: '100000',
    script_type: 'PAYTOADDRESS',
};

const changeOutput: PROTO.TxOutputType = {
    address_n: [2147483732, 2147483648, 2147483648, 1, 0],
    amount: '50000',
    script_type: 'PAYTOWITNESS',
};

const paymentRequest: PROTO.PaymentRequest = {
    recipient_name: 'Provider',
    signature: '00',
};

describe('validatePaymentRequestIndexes', () => {
    const markedDeposit: PROTO.TxOutputType = { ...depositOutput, payment_req_index: 0 };

    it('accepts outputs without payment requests', () => {
        expect(() =>
            validatePaymentRequestIndexes([depositOutput, changeOutput], undefined),
        ).not.toThrow();
    });

    it('accepts a payment request covering only the marked deposit', () => {
        expect(() =>
            validatePaymentRequestIndexes([markedDeposit, changeOutput], [paymentRequest]),
        ).not.toThrow();
    });

    it('throws when no output references the payment request', () => {
        expect(() =>
            validatePaymentRequestIndexes([depositOutput, changeOutput], [paymentRequest]),
        ).toThrow('Payment request 0 is not referenced by any output payment_req_index');
    });

    it('throws when an output references a missing payment request', () => {
        expect(() => validatePaymentRequestIndexes([markedDeposit, changeOutput], [])).toThrow(
            'Output payment_req_index 0 has no matching payment request',
        );
    });
});

describe('core/methods/tx/outputs', () => {
    describe('validateTrezorOutputs', () => {
        const coinInfo: any = { network: networks.bitcoin, label: 'Bitcoin' };
        fixtures.validateTrezorOutputs.forEach((f: any) => {
            it(f.description, () => {
                if (f.result) {
                    expect(validateTrezorOutputs(f.params, coinInfo)).toMatchObject(f.result);
                } else {
                    expect(() => validateTrezorOutputs(f.params, coinInfo)).toThrow(f.error);
                }
            });
        });
    });
});
