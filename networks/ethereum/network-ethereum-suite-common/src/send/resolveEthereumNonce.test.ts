import { createMockDeps, mock } from '@trezor/dependency-injection';
import {
    type RbfTransactionParamsEthereum,
    type SignTransactionAccount,
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type ResolveEthereumNonceDeps,
    type ResolveEthereumNonceParams,
    createResolveEthereumNonce,
} from './resolveEthereumNonce';

const FOREIGN_SIGNER = '0x0F6666bC699aec39b846E898473e9CAec5a6b821';
const eth = asNetworkSymbol('eth');

const ethAccount: SignTransactionAccount = {
    symbol: eth,
    networkType: 'ethereum',
    accountType: 'normal',
    deviceState: 'state@x:0',
    descriptor: asAccountDescriptor('0x1111111111111111111111111111111111111111'),
    path: "m/44'/60'/0'/0/0",
};

type EvmTxOptions = {
    confirmed?: boolean;
    type?: string;
    signer?: string;
};

const evmTx = (
    nonce: number,
    { confirmed = true, type = 'sent', signer = ethAccount.descriptor }: EvmTxOptions = {},
): WalletAccountTransaction =>
    ({
        type,
        txid: `0x${nonce}`,
        blockHeight: confirmed ? 100 : 0,
        descriptor: ethAccount.descriptor,
        details: {
            vin: [
                {
                    n: 0,
                    isAddress: true,
                    addresses: [signer],
                    isAccountOwned: signer === ethAccount.descriptor || undefined,
                },
            ],
            vout: [],
        },
        ethereumSpecific: {
            status: confirmed ? 1 : -1,
            nonce,
            gasLimit: 21000,
            gasUsed: confirmed ? 21000 : undefined,
            gasPrice: '0',
        },
    }) as unknown as WalletAccountTransaction;

const rbf = (ethereumNonce: number): RbfTransactionParamsEthereum => ({
    type: 'ethereum',
    txid: `0x${ethereumNonce}`,
    outputs: [],
    ethereumNonce,
    transactionData: '',
    gasPrice: '20',
    maxFeePerGas: '20',
    maxPriorityFeePerGas: '2',
});

const accountWithNonce = (nonce: number): SignTransactionAccount => ({
    ...ethAccount,
    misc: { nonce: nonce.toString() },
});

describe(createResolveEthereumNonce.name, () => {
    let getAccountInfo: ReturnType<
        typeof mock<ReturnType<ResolveEthereumNonceDeps['getTrezorBlockchain']>['getAccountInfo']>
    >;

    const resolveEthereumNonce = (params: ResolveEthereumNonceParams) =>
        createResolveEthereumNonce(
            createMockDeps<ResolveEthereumNonceDeps>({
                getTrezorBlockchain: () => ({ getAccountInfo }),
            }),
        )(params);

    beforeEach(() => {
        getAccountInfo = mock<
            ReturnType<ResolveEthereumNonceDeps['getTrezorBlockchain']>['getAccountInfo']
        >(() => Promise.resolve({ success: true, payload: { misc: { nonce: '0' } } } as any));
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => jest.restoreAllMocks());

    it('reuses the RBF nonce and does not fetch from the backend', async () => {
        const result = await resolveEthereumNonce({
            selectedAccount: ethAccount,
            rbfParams: rbf(7),
            accountTransactions: [],
            fetchConfirmedNonce: false,
        });

        expect(result).toEqual({ nonce: '7', confirmedNonce: '7' });
        expect(getAccountInfo).not.toHaveBeenCalled();
    });

    it('returns account nonce when there are no pending txs', async () => {
        const result = await resolveEthereumNonce({
            selectedAccount: accountWithNonce(0),
            accountTransactions: [],
            fetchConfirmedNonce: false,
        });

        expect(result).toEqual({ nonce: '0', confirmedNonce: '0' });
    });

    it('uses account nonce as the confirmed nonce baseline', async () => {
        const result = await resolveEthereumNonce({
            selectedAccount: accountWithNonce(5),
            accountTransactions: [],
            fetchConfirmedNonce: false,
        });

        expect(result).toEqual({ nonce: '5', confirmedNonce: '5' });
    });

    it('walks past contiguous pending txs to the next free nonce', async () => {
        const result = await resolveEthereumNonce({
            selectedAccount: accountWithNonce(5),
            accountTransactions: [
                evmTx(5, { confirmed: false }),
                evmTx(6, { confirmed: false }),
                evmTx(7, { confirmed: false }),
            ],
            fetchConfirmedNonce: false,
        });

        expect(result).toEqual({ nonce: '8', confirmedNonce: '5' });
    });

    it('ignores a gapped pending tx and suggests filling the gap', async () => {
        const result = await resolveEthereumNonce({
            selectedAccount: accountWithNonce(6),
            accountTransactions: [evmTx(13, { confirmed: false })],
            fetchConfirmedNonce: false,
        });

        expect(result).toEqual({ nonce: '6', confirmedNonce: '6' });
    });

    it('ignores received transactions', async () => {
        const result = await resolveEthereumNonce({
            selectedAccount: accountWithNonce(3),
            accountTransactions: [evmTx(99, { confirmed: false, type: 'recv' })],
            fetchConfirmedNonce: false,
        });

        expect(result).toEqual({ nonce: '3', confirmedNonce: '3' });
    });

    it('ignores a transaction the account did not sign, however it is labelled', async () => {
        // A stranger's token transfer *out of* the account is labelled 'sent' and indexed against
        // the account, but carries the stranger's nonce. Counting it offered a nonce one slot too
        // high, which cannot be mined until the skipped slot is filled.
        const result = await resolveEthereumNonce({
            selectedAccount: accountWithNonce(3),
            accountTransactions: [
                evmTx(3, { confirmed: true, signer: FOREIGN_SIGNER }),
                evmTx(4, { confirmed: false, signer: FOREIGN_SIGNER }),
            ],
            fetchConfirmedNonce: false,
        });

        expect(result).toEqual({ nonce: '3', confirmedNonce: '3' });
    });

    it('falls back to account nonce when the backend fetch fails', async () => {
        getAccountInfo.mockResolvedValue({ success: false } as any);

        const result = await resolveEthereumNonce({
            selectedAccount: accountWithNonce(5),
            accountTransactions: [],
            fetchConfirmedNonce: true,
        });

        expect(result).toEqual({ nonce: '5', confirmedNonce: '5' });
    });

    it('prefers the backend confirmed nonce when blockbook provides it', async () => {
        getAccountInfo.mockResolvedValue({
            success: true,
            payload: { misc: { nonce: '10', confirmedNonce: '9' } },
        } as any);

        const result = await resolveEthereumNonce({
            selectedAccount: accountWithNonce(3),
            accountTransactions: [],
            fetchConfirmedNonce: true,
        });

        expect(result).toEqual({ nonce: '9', confirmedNonce: '9' });
    });

    it('trusts the backend confirmed nonce even when local tx history has a bogus/corrupted nonce', async () => {
        // Regression: a single malformed local tx record (e.g. nonce 335753) must not push a
        // trusted, backend-fetched confirmedNonce upward — that reconciliation only applies to the
        // untrusted account.misc.nonce fallback, not to a confirmedNonce the backend vouches for.
        getAccountInfo.mockResolvedValue({
            success: true,
            payload: { misc: { nonce: '1418', confirmedNonce: '1418' } },
        } as any);

        const result = await resolveEthereumNonce({
            selectedAccount: accountWithNonce(1418),
            accountTransactions: [evmTx(335753, { confirmed: true })],
            fetchConfirmedNonce: true,
        });

        expect(result).toEqual({ nonce: '1418', confirmedNonce: '1418' });
    });
});
