import { testMocks } from '@suite-common/test-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { CSV_NEWLINE, CSV_SEPARATOR } from '@trezor/utils';

import {
    type ExportData,
    type ExportedTransaction,
    getExportedFileName,
    prepareCsv,
    prepareJson,
    preparePdf,
} from './exportTransactionsUtils';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');

const ACCOUNT_CSV_HEADER = [
    'Timestamp',
    'Date',
    'Time',
    'Type',
    'Transaction ID',
    'Fee',
    'Fee unit',
    'Address',
    'Label',
    'Amount',
    'Amount unit',
    'Fiat (USD)',
    'Other',
];

const WALLET_CSV_HEADER = [
    'Timestamp',
    'Date',
    'Time',
    'Account',
    'Network',
    'Type',
    'Transaction ID',
    'Fee',
    'Fee unit',
    'Address',
    'Label',
    'Amount',
    'Amount unit',
    'Fiat (USD)',
    'Other',
];

type MockExportedTransactionParams = {
    transaction: WalletAccountTransaction;
    accountName: string;
    isPhishing?: boolean;
};

const mockExportedTransaction = ({
    transaction,
    accountName,
    isPhishing = false,
}: MockExportedTransactionParams): ExportedTransaction => ({
    transaction,
    accountName,
    isPhishing,
});

const btcTransaction = mockExportedTransaction({
    accountName: 'Savings',
    transaction: testMocks.getWalletTransaction({
        txid: 'btc-txid',
        symbol: BTC,
        type: 'sent',
        amount: '100000000',
        fee: '1000',
        targets: [{ n: 0, addresses: ['bc1-recipient'], isAddress: true, amount: '100000000' }],
    }),
});

const ethTransaction = mockExportedTransaction({
    accountName: 'Ethereum #1',
    transaction: testMocks.getWalletTransaction({
        txid: 'eth-txid',
        symbol: ETH,
        type: 'recv',
        amount: '2000000000000000000',
        fee: '21000000000000',
        targets: [
            { n: 0, addresses: ['0x-recipient'], isAddress: true, amount: '2000000000000000000' },
        ],
    }),
});

const phishingTransaction = mockExportedTransaction({
    accountName: 'Ethereum #1',
    isPhishing: true,
    transaction: testMocks.getWalletTransaction({ txid: 'phishing-txid', symbol: ETH }),
});

const accountData: ExportData = {
    name: 'Savings',
    symbol: BTC,
    type: 'csv',
    transactions: [btcTransaction],
    baseCurrencyCode: 'usd',
};

const walletData: ExportData = {
    name: 'My Trezor',
    type: 'csv',
    transactions: [btcTransaction, ethTransaction, phishingTransaction],
    baseCurrencyCode: 'usd',
};

const parseCsv = (csv: string) => {
    const [header = [], ...rows] = csv.split(CSV_NEWLINE).map(line => line.split(CSV_SEPARATOR));

    return {
        header,
        rows: rows.map(row =>
            Object.fromEntries(header.map((title, index) => [title, row[index]])),
        ),
    };
};

describe(prepareCsv.name, () => {
    it('keeps the columns of a single account export', () => {
        const { header, rows } = parseCsv(prepareCsv(accountData));

        expect(header).toEqual(ACCOUNT_CSV_HEADER);
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
            'Transaction ID': 'btc-txid',
            Type: 'SENT',
            Fee: '0.00001',
            'Fee unit': 'BTC',
            Address: 'bc1-recipient',
            Amount: '1',
            'Amount unit': 'BTC',
        });
    });

    it('names the account and the network of each row of an export across accounts', () => {
        const { header, rows } = parseCsv(prepareCsv(walletData));

        expect(header).toEqual(WALLET_CSV_HEADER);
        expect(rows).toEqual([
            expect.objectContaining({
                'Transaction ID': 'btc-txid',
                Account: 'Savings',
                Network: 'Bitcoin',
                Amount: '1',
                'Amount unit': 'BTC',
                'Fee unit': 'BTC',
            }),
            expect.objectContaining({
                'Transaction ID': 'eth-txid',
                Account: 'Ethereum #1',
                Network: 'Ethereum',
                Amount: '2',
                'Amount unit': 'ETH',
            }),
        ]);
    });

    it('leaves suspicious transactions out', () => {
        expect(prepareCsv(walletData)).not.toContain('phishing-txid');
    });
});

describe(preparePdf.name, () => {
    const getTable = (data: ExportData) => {
        const [content] = [preparePdf(data).content].flat();

        return typeof content === 'object' && 'table' in content ? content.table : undefined;
    };

    it('keeps the columns and the title of a single account export', () => {
        const table = getTable(accountData);

        expect(table?.body[0]).toEqual([
            'Date & Time',
            'Type',
            'Transaction ID',
            'Fee',
            'Address',
            'Amount',
        ]);
        expect(table?.widths).toHaveLength(6);
        expect(JSON.stringify(preparePdf(accountData).header)).toContain('Savings (BTC)');
    });

    it('adds the account and the network to an export across accounts, titled by the wallet', () => {
        const table = getTable(walletData);

        expect(table?.body[0]).toEqual([
            'Date & Time',
            'Account',
            'Network',
            'Type',
            'Transaction ID',
            'Fee',
            'Address',
            'Amount',
        ]);
        expect(table?.widths).toHaveLength(8);
        expect(table?.body[1]).toEqual(
            expect.arrayContaining(['Savings', 'Bitcoin', 'btc-txid', '1 BTC']),
        );
        expect(table?.body[2]).toEqual(
            expect.arrayContaining(['Ethereum #1', 'Ethereum', 'eth-txid', '2 ETH']),
        );
        expect(table?.body).toHaveLength(3);
        expect(JSON.stringify(preparePdf(walletData).header)).toContain('"My Trezor"');
    });
});

describe(prepareJson.name, () => {
    it('keeps the shape of a single account export', () => {
        expect(JSON.parse(prepareJson(accountData))).toEqual({
            coin: 'btc',
            transactions: [expect.objectContaining({ txid: 'btc-txid', amount: '1' })],
        });
        expect(prepareJson(accountData)).not.toContain('accountName');
    });

    it('names the account of each transaction of an export across accounts', () => {
        expect(JSON.parse(prepareJson(walletData))).toEqual({
            transactions: [
                expect.objectContaining({
                    txid: 'btc-txid',
                    symbol: 'btc',
                    accountName: 'Savings',
                    amount: '1',
                }),
                expect.objectContaining({
                    txid: 'eth-txid',
                    symbol: 'eth',
                    accountName: 'Ethereum #1',
                    amount: '2',
                }),
                expect.objectContaining({ txid: 'phishing-txid' }),
            ],
        });
    });
});

describe(getExportedFileName.name, () => {
    it('names the file after the wallet and the time of the export', () => {
        expect(getExportedFileName('My Trezor Safe 5', 'csv')).toMatch(
            /^My_Trezor_Safe_5_\d{8}T\d{6}\.csv$/,
        );
    });
});
