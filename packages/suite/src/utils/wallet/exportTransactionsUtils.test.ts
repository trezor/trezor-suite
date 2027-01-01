import { testMocks } from '@suite-common/test-utils';
import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import { blockbookUtils } from '@trezor/blockchain-link-utils';
import {
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { formatData } from './exportTransactionsUtils';

const account = asAccountDescriptor('0x1111111111111111111111111111111111111111');
const vault = '0x2222222222222222222222222222222222222222';
const pool = '0xD523794C879D9eC028960a231F866758e405bE34';
const treasury = '0x19449f0f696703Aa3b1485DfA2d855F33659397a';
const fee = '0.000021';
const ethereum = asNetworkSymbol('eth');

const makeTokenTransfer = (
    symbol: string,
    contractDigit: string,
    from: string,
    to: string,
    value: string,
): NonNullable<BlockbookTransaction['tokenTransfers']>[number] => ({
    standard: 'ERC20',
    type: 'ERC20',
    contract: '0x' + contractDigit.repeat(40),
    symbol,
    from,
    to,
    decimals: 6,
    value,
});

const makeTransaction = (
    overrides: Partial<BlockbookTransaction> = {},
): WalletAccountTransaction => {
    const transaction = blockbookUtils.transformTransaction(
        {
            txid: '1'.repeat(64),
            blockHeight: 100,
            blockTime: 1565797979,
            confirmations: 2,
            value: '0',
            fees: '21000000000000',
            vin: [{ n: 0, addresses: [account], isAddress: true }],
            vout: [{ n: 0, addresses: [vault], isAddress: true, value: '0' }],
            ethereumSpecific: { status: 1, nonce: 1, gasUsed: 21000, gasPrice: '1000000000' },
            ...overrides,
        },
        account,
    );

    return testMocks.getWalletTransaction({
        ...transaction,
        descriptor: account,
        symbol: ethereum,
    });
};

const readText = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blob);
    });

const exportRows = async (transaction: WalletAccountTransaction) => {
    const blob = await formatData(
        {
            symbol: transaction.symbol,
            accountName: 'Test account',
            type: 'csv',
            transactions: [transaction],
            baseCurrencyCode: 'usd',
        },
        {},
        [transaction.txid],
    );

    if (!blob) {
        throw new Error('Expected a CSV export');
    }

    return (await readText(blob))
        .split('\n')
        .slice(1)
        .map(line => {
            const [, , , type, , rowFee, feeSymbol, address, , amount, symbol] = line.split(',');

            return { type, fee: rowFee, feeSymbol, address, amount, symbol };
        });
};

describe(formatData.name, () => {
    it.each([
        {
            action: 'deposit',
            debit: makeTokenTransfer('USDC', '3', account, vault, '10000000'),
            credit: makeTokenTransfer('SHARE', '4', vault, account, '8000000'),
            debitAmount: '10',
            creditAmount: '8',
        },
        {
            action: 'redemption',
            debit: makeTokenTransfer('SHARE', '4', account, vault, '8000000'),
            credit: makeTokenTransfer('USDC', '3', vault, account, '10000000'),
            debitAmount: '8',
            creditAmount: '10',
        },
    ])(
        'uses each transfer direction in a vault $action',
        async ({ debit, credit, debitAmount, creditAmount }) => {
            const transaction = makeTransaction({ tokenTransfers: [debit, credit] });
            expect(transaction.type).toBe('sent');

            expect(await exportRows(transaction)).toEqual([
                {
                    type: 'SENT',
                    address: vault,
                    amount: debitAmount,
                    symbol: debit.symbol,
                    fee,
                    feeSymbol: 'ETH',
                },
                {
                    type: 'RECV',
                    address: account,
                    amount: creditAmount,
                    symbol: credit.symbol,
                    fee: '',
                    feeSymbol: '',
                },
            ]);
        },
    );

    it('puts the fee on the debit without reordering a redemption reported credit-first', async () => {
        const transaction = makeTransaction({
            tokenTransfers: [
                makeTokenTransfer('USDC', '3', vault, account, '10000000'),
                makeTokenTransfer('SHARE', '4', account, vault, '8000000'),
            ],
        });

        expect(await exportRows(transaction)).toEqual([
            {
                type: 'RECV',
                address: account,
                amount: '10',
                symbol: 'USDC',
                fee: '',
                feeSymbol: '',
            },
            { type: 'SENT', address: vault, amount: '8', symbol: 'SHARE', fee, feeSymbol: 'ETH' },
        ]);
    });

    it('keeps the fee on the first row when the account initiates an all-credit export', async () => {
        const transaction = makeTransaction({
            tokenTransfers: [
                makeTokenTransfer('USDC', '3', vault, account, '10000000'),
                makeTokenTransfer('SHARE', '4', vault, account, '8000000'),
            ],
        });

        expect(await exportRows(transaction)).toEqual([
            { type: 'RECV', address: account, amount: '10', symbol: 'USDC', fee, feeSymbol: 'ETH' },
            {
                type: 'RECV',
                address: account,
                amount: '8',
                symbol: 'SHARE',
                fee: '',
                feeSymbol: '',
            },
        ]);
    });

    it('omits the pool-to-treasury trace and reports a wallet payout as received', async () => {
        const transaction = makeTransaction({
            value: '1000000000000000000',
            vout: [{ n: 0, addresses: [pool], isAddress: true, value: '1000000000000000000' }],
            ethereumSpecific: {
                status: 1,
                nonce: 1,
                gasUsed: 21000,
                gasPrice: '1000000000',
                internalTransfers: [
                    { type: 0, from: pool, to: treasury, value: '1000000000000000000' },
                    { type: 0, from: pool, to: account, value: '200000000000000000' },
                ],
            },
        });
        expect(transaction.internalTransfers.map(transfer => transfer.type)).toEqual([
            'external',
            'recv',
        ]);

        expect(await exportRows(transaction)).toEqual([
            { type: 'SENT', address: pool, amount: '1', symbol: 'ETH', fee, feeSymbol: 'ETH' },
            {
                type: 'RECV',
                address: account,
                amount: '0.2',
                symbol: 'ETH',
                fee: '',
                feeSymbol: '',
            },
        ]);
    });

    it('does not charge the wallet for a transfer initiated by another account', async () => {
        const transaction = makeTransaction({
            vin: [{ n: 0, addresses: [vault], isAddress: true }],
            vout: [{ n: 0, addresses: [account], isAddress: true, value: '1000000000000000000' }],
            tokenTransfers: [makeTokenTransfer('SHARE', '4', account, vault, '8000000')],
        });
        expect(transaction.type).toBe('sent');

        expect(await exportRows(transaction)).toEqual([
            { type: 'RECV', address: account, amount: '1', symbol: 'ETH', fee: '', feeSymbol: '' },
            { type: 'SENT', address: vault, amount: '8', symbol: 'SHARE', fee: '', feeSymbol: '' },
        ]);
    });

    it('preserves failed Ethereum rows and their fee', async () => {
        const transaction = makeTransaction({
            ethereumSpecific: { status: 0, nonce: 1, gasUsed: 21000, gasPrice: '1000000000' },
        });

        expect(await exportRows(transaction)).toEqual([
            { type: 'FAILED', address: vault, amount: '0', symbol: 'ETH', fee, feeSymbol: 'ETH' },
        ]);
    });

    it('keeps the transaction-level direction and fee for Bitcoin', async () => {
        const transaction = testMocks.getWalletTransaction();

        expect(await exportRows(transaction)).toEqual([
            {
                type: 'SENT',
                address: transaction.targets[0].addresses?.[0],
                amount: '0.00001',
                symbol: 'BTC',
                fee: '0.00000144',
                feeSymbol: 'BTC',
            },
        ]);
    });
});
