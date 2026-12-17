import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import { validatePath } from '@trezor/connect-common';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import { getPaymentRequestOutputsThunk } from './getPaymentRequestOutputs';
import { accounts } from '../../reducers/__fixtures__/account';
import { formatSlip24SendAmountByNetwork } from '../../utils/signature/signatureUtils';

const getAssociatedTokenAccountAddressMock = jest.fn();

jest.mock('@trezor/network-solana/runtime', () => ({
    __esModule: true,
    default: () =>
        Promise.resolve({ getAssociatedTokenAccountAddress: getAssociatedTokenAccountAddressMock }),
}));

const [account] = accounts;
if (!account) {
    throw new Error('Missing test fixture');
}
const network = getNetwork(account.symbol);

const paymentAddress = 'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq';

const composedLevels = {
    type: 'final',
    totalSpent: '100000',
    fee: '1000',
    feePerByte: '10',
    bytes: 250,
    outputs: [
        { address: paymentAddress, amount: '50000', script_type: 'PAYTOADDRESS' },
        {
            address_n: validatePath("m/84'/0'/0'/1/0"),
            amount: '49000',
            script_type: 'PAYTOWITNESS',
        },
    ],
} as unknown as GeneralPrecomposedTransactionFinal;

const createMockStore = () =>
    createTestCompositionRoot<void, Record<string, never>>({
        reducer: () => ({}),
    }).services.store;

describe('getPaymentRequestOutputsThunk', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('leaves the change output out of the payment request outputs', async () => {
        const result = await createMockStore().dispatch(
            getPaymentRequestOutputsThunk({ network, composedLevels }),
        );

        expect(result.type).toBe(getPaymentRequestOutputsThunk.fulfilled.type);
        expect(result.payload).toEqual([
            {
                address: paymentAddress,
                amount: formatSlip24SendAmountByNetwork({ value: '50000', network }),
            },
        ]);
    });

    it('keeps the message of a failed Solana token account lookup as an unexpected cause', async () => {
        getAssociatedTokenAccountAddressMock.mockRejectedValue(new Error('Invalid mint'));
        const solanaComposedLevels = {
            ...composedLevels,
            outputs: [{ address: paymentAddress, amount: '50000', script_type: 'PAYTOADDRESS' }],
            token: { contract: 'mint-address', standard: 'SPL' },
        } as unknown as GeneralPrecomposedTransactionFinal;

        const result = await createMockStore().dispatch(
            getPaymentRequestOutputsThunk({
                network: getNetwork('sol'),
                composedLevels: solanaComposedLevels,
            }),
        );

        expect(result.type).toBe(getPaymentRequestOutputsThunk.rejected.type);
        expect(result.payload).toEqual({
            type: 'sign-tx-error',
            code: 'payment-requests-failed',
            cause: { source: 'unexpected', message: 'Invalid mint' },
        });
    });
});
