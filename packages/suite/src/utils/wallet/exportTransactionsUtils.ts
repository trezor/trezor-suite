import { format } from 'date-fns';
import type PdfMake from 'pdfmake/build/pdfmake';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';

import { trezorLogo } from '@suite-common/suite-constants';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { subtypeToStakeTypeMap } from '@suite-common/wallet-core';
import {
    type ExportFileType,
    type RatesByTimestamps,
    type Timestamp,
} from '@suite-common/wallet-types';
import {
    convertAmountSubunitsToUnits,
    formatNetworkAmount,
    getCardanoStakingAmount,
    getFiatRateKey,
    getNftTokenId,
    isNftTokenTransfer,
    roundTimestampToNearestPastHour,
} from '@suite-common/wallet-utils';
import type { BaseCurrencyCode } from '@trezor/blockchain-link-types';
import { type TransactionTarget } from '@trezor/connect';
import { fromWei, getEffectiveGasPrice } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import {
    BigNumber,
    CSV_NEWLINE,
    CSV_SEPARATOR,
    isNotNull,
    localizeNumber,
    sanitizeCsvValue,
} from '@trezor/utils';

type AccountTransactionForExports = Omit<WalletAccountTransaction, 'targets'> & {
    targets: (TransactionTarget & { outputLabel?: string })[];
};

export type ExportedTransaction = {
    transaction: AccountTransactionForExports;
    accountName: string;
    /** A suspicious transaction is left out of the CSV and the PDF. */
    isPhishing: boolean;
};

export type ExportData = {
    /** Names the document: the account, or the wallet when the export spans accounts. */
    name: string;
    /**
     * The network of a single account's export. An export across accounts has none: each of its
     * rows names its own account and network instead.
     */
    symbol?: NetworkSymbol;
    type: ExportFileType;
    transactions: ExportedTransaction[];
    baseCurrencyCode: BaseCurrencyCode;
};

type Fields = {
    [key: string]: string;
    timestamp: string;
    date: string;
    time: string;
    account: string;
    network: string;
    type: string;
    txid: string;
    fee: string;
    feeSymbol: string;
    address: string;
    label: string;
    amount: string;
    symbol: string;
    fiat: string;
    other: string;
};

// Docs: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/format
const dateFormat = {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
} as const;

const timeFormat = {
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    timeZoneName: 'shortOffset',
} as const;

const formatIfDefined = (amount: string | undefined, symbol: NetworkSymbol) =>
    amount ? formatNetworkAmount(amount, symbol) : undefined;

const formatAmounts =
    (symbol: NetworkSymbol) =>
    (tx: AccountTransactionForExports): AccountTransactionForExports => ({
        ...tx,
        tokens: tx.tokens.map(token => ({
            ...token,
            amount: isNftTokenTransfer(token)
                ? `ID ${getNftTokenId(token)}`
                : convertAmountSubunitsToUnits(token.amount, token.decimals),
        })),
        internalTransfers: tx.internalTransfers.map(internal => ({
            ...internal,
            amount: formatNetworkAmount(internal.amount, symbol),
        })),
        amount: formatNetworkAmount(tx.amount, symbol),
        fee: formatNetworkAmount(tx.fee, symbol),
        targets: tx.targets.map(tr => ({
            ...tr,
            amount: formatIfDefined(tr.amount, symbol),
        })),
        details: {
            ...tx.details,
            vin: tx.details.vin.map(v => ({
                ...v,
                value: formatIfDefined(v.value, symbol),
            })),
            vout: tx.details.vout.map(v => ({
                ...v,
                value: formatIfDefined(v.value, symbol),
            })),
            totalInput: formatNetworkAmount(tx.details.totalInput, symbol),
            totalOutput: formatNetworkAmount(tx.details.totalOutput, symbol),
        },
        ethereumSpecific: tx.ethereumSpecific
            ? {
                  ...tx.ethereumSpecific,
                  gasPrice: fromWei(getEffectiveGasPrice(tx.ethereumSpecific)).toGwei(),
              }
            : undefined,
        cardanoSpecific: tx.cardanoSpecific
            ? {
                  ...tx.cardanoSpecific,
                  withdrawal: formatIfDefined(tx.cardanoSpecific.withdrawal, symbol),
                  deposit: formatIfDefined(tx.cardanoSpecific.deposit, symbol),
              }
            : undefined,
    });

const loadPdfMake = async () => {
    const pdfMake = (await import(/* webpackChunkName: "pdfMake" */ 'pdfmake/build/pdfmake'))
        .default;
    const vfs = (await import(/* webpackChunkName: "pdfFonts" */ 'pdfmake/build/vfs_fonts'))
        .default;
    if (vfs) {
        pdfMake.addVirtualFileSystem(vfs);
    }

    return pdfMake;
};

const makePdf = (definitions: TDocumentDefinitions, pdfMake: typeof PdfMake): Promise<Blob> =>
    pdfMake.createPdf(definitions).getBlob();

const prepareContent = (data: ExportData, historicFiatRates?: RatesByTimestamps): Fields[] => {
    const { transactions, baseCurrencyCode } = data;

    return transactions
        .filter(({ isPhishing }) => !isPhishing)
        .flatMap(({ transaction, accountName }) => {
            const t = formatAmounts(transaction.symbol)(transaction);
            const sharedData = {
                date: new Intl.DateTimeFormat('default', dateFormat).format(
                    (t.blockTime || 0) * 1000,
                ),
                time: new Intl.DateTimeFormat('default', timeFormat).format(
                    (t.blockTime || 0) * 1000,
                ),
                timestamp: t.blockTime?.toString() || '',
                account: accountName,
                network: getNetwork(t.symbol).name,
                type: t.type.toUpperCase(),
                txid: t.txid,
            };
            const symbol = getNetworkDisplaySymbol(t.symbol);
            const fiatRateKey = getFiatRateKey(t.symbol, baseCurrencyCode);
            const roundedTimestamp = roundTimestampToNearestPastHour(t.blockTime as Timestamp);
            const historicRate = historicFiatRates?.[fiatRateKey]?.[roundedTimestamp];

            let hasFeeBeenAlreadyUsed = t.type === 'recv'; // TODO: use similar logic as in TransactionItem
            let tokens: Array<Fields | null> = [];
            let internalTransfers: Array<Fields | null> = [];
            let targets: Array<Fields | null> = [];
            let cardanoStaking: Array<Fields | null> = [];

            const getFiatAmount = (amount?: string, historicRate?: number) =>
                amount && historicRate
                    ? localizeNumber(
                          new BigNumber(amount).multipliedBy(historicRate).toNumber(),
                          undefined,
                          2,
                          2,
                      ).toString()
                    : '';

            if (t.targets.length > 0) {
                targets = t.targets.map(target => {
                    if (!target?.addresses?.length || !target?.amount) {
                        return null;
                    }
                    const targetData = {
                        ...sharedData,
                        fee: !hasFeeBeenAlreadyUsed ? t.fee : '', // fee only once per tx
                        feeSymbol: !hasFeeBeenAlreadyUsed ? symbol : '',
                        address: target.isAddress ? (target.addresses[0] ?? '') : '', // SENT - it is destination address, RECV - it is MY address
                        label: target.isAddress && target.outputLabel ? target.outputLabel : '',
                        amount: target.isAddress ? target.amount : '',
                        symbol: target.isAddress ? symbol : '',
                        fiat: target.isAddress ? getFiatAmount(target.amount, historicRate) : '',
                        other: !target.isAddress ? (target.addresses[0] ?? '') : '', // e.g. OP_RETURN
                    };
                    hasFeeBeenAlreadyUsed = true;

                    return targetData;
                });
            }

            if (t.tokens.length > 0) {
                tokens = t.tokens.map(token => {
                    if (!token?.contract || !token?.amount) {
                        return null;
                    }

                    const tokenFiatRateKey = getFiatRateKey(
                        t.symbol,
                        baseCurrencyCode,
                        token.contract as TokenAddress,
                    );
                    const historicTokenRate =
                        historicFiatRates?.[tokenFiatRateKey]?.[roundedTimestamp];

                    const tokenData = {
                        ...sharedData,
                        fee: !hasFeeBeenAlreadyUsed ? t.fee : '', // fee only once per tx
                        feeSymbol: !hasFeeBeenAlreadyUsed ? symbol : '',
                        address: token.to || '', // SENT - it is destination address, RECV - it is MY address
                        label: '', // token transactions do not have labels
                        amount: token.amount, // TODO: what to show if token.decimals missing so amount is not formatted correctly?
                        symbol: token.symbol || token.contract, // if symbol not available, use contract address
                        fiat: getFiatAmount(token.amount, historicTokenRate),
                        other: '',
                    };
                    hasFeeBeenAlreadyUsed = true;

                    return tokenData;
                });
            }

            if (t.internalTransfers.length > 0) {
                internalTransfers = t.internalTransfers.map(internal => {
                    const internalTransferData = {
                        ...sharedData,
                        fee: !hasFeeBeenAlreadyUsed ? t.fee : '', // fee only once per tx
                        feeSymbol: !hasFeeBeenAlreadyUsed ? symbol : '',
                        address: internal.to || '', // SENT - it is destination address, RECV - it is MY address
                        label: '', // internal transactions do not have labels
                        amount: internal.amount,
                        symbol, // if symbol not available, use contract address
                        fiat: getFiatAmount(internal.amount, historicRate),
                        other: '',
                    };
                    hasFeeBeenAlreadyUsed = true;

                    return internalTransferData;
                });
            }

            if (t.cardanoSpecific?.subtype) {
                const { subtype } = t.cardanoSpecific;

                const amount = getCardanoStakingAmount(t.cardanoSpecific);

                const stakeTypeLabel = (() => {
                    switch (subtypeToStakeTypeMap[subtype]) {
                        case 'stake':
                            return 'Stake';
                        case 'unstake':
                            return 'Unstake';
                        case 'claim':
                            return 'Claim rewards';
                        case 'change-delegate':
                            return 'Change delegate';
                        default:
                            return '';
                    }
                })();

                cardanoStaking = [
                    {
                        ...sharedData,
                        symbol,
                        amount,
                        fee: !hasFeeBeenAlreadyUsed ? t.fee : '',
                        feeSymbol: !hasFeeBeenAlreadyUsed ? symbol : '',
                        address: stakeTypeLabel,
                        label: '',
                        fiat: getFiatAmount(amount, historicRate),
                        other: '',
                    },
                ];

                hasFeeBeenAlreadyUsed = true;
            }

            return [...targets, ...tokens, ...internalTransfers, ...cardanoStaking];
        })
        .filter(isNotNull);
};

export const prepareCsv = (data: ExportData, historicFiatRates?: RatesByTimestamps) => {
    const csvFields: Record<string, string> = {
        timestamp: 'Timestamp',
        date: 'Date',
        time: 'Time',
        // One account's export says which account and network it is in its name alone.
        ...(data.symbol === undefined && { account: 'Account', network: 'Network' }),
        type: 'Type',
        txid: 'Transaction ID',
        fee: 'Fee',
        feeSymbol: 'Fee unit',
        address: 'Address',
        label: 'Label',
        amount: 'Amount',
        symbol: 'Amount unit',
        fiat: `Fiat (${data.baseCurrencyCode.toUpperCase()})`,
        other: 'Other',
    };

    const content = prepareContent(data, historicFiatRates);

    const lines: string[] = [];

    const fieldKeys = Object.keys(csvFields);
    const fieldValues = Object.values(csvFields);

    // Prepare header
    let line: string[] = [];
    fieldValues.forEach(v => {
        line.push(v);
    });

    lines.push(line.join(CSV_SEPARATOR));

    // Prepare data
    content.forEach(item => {
        line = [];

        fieldKeys.forEach(field => {
            line.push(sanitizeCsvValue(item[field] ?? ''));
        });

        lines.push(line.join(CSV_SEPARATOR));
    });

    return lines.join(CSV_NEWLINE);
};

type PdfColumn = {
    title: string;
    width: number;
    getText: (item: Fields) => string;
};

const PDF_DATE_TIME_COLUMN: PdfColumn = {
    title: 'Date & Time',
    width: 45,
    getText: item => `${item.date}, ${item.time}`,
};
const PDF_TYPE_COLUMN: PdfColumn = { title: 'Type', width: 30, getText: item => item.type };

const getPdfTransactionIdColumn = (width: number): PdfColumn => ({
    title: 'Transaction ID',
    width,
    getText: item => item.txid,
});
const getPdfFeeColumn = (width: number): PdfColumn => ({
    title: 'Fee',
    width,
    getText: item => `${item.fee} ${item.feeSymbol}`,
});
const getPdfAddressColumn = (width: number): PdfColumn => ({
    title: 'Address',
    width,
    getText: item =>
        `${item.address}${item.label ? ` - ${item.label}` : ''}${item.other ? ` ${item.other}` : ''}`,
});
const getPdfAmountColumn = (width: number): PdfColumn => ({
    title: 'Amount',
    width,
    getText: item => `${item.amount} ${item.symbol}`,
});

const PDF_ACCOUNT_COLUMNS: PdfColumn[] = [
    PDF_DATE_TIME_COLUMN,
    PDF_TYPE_COLUMN,
    getPdfTransactionIdColumn(290),
    getPdfFeeColumn(65),
    getPdfAddressColumn(203),
    getPdfAmountColumn(65),
];

// The account and the network take their width from the two columns of long hashes, which wrap.
const PDF_WALLET_COLUMNS: PdfColumn[] = [
    PDF_DATE_TIME_COLUMN,
    { title: 'Account', width: 60, getText: item => item.account },
    { title: 'Network', width: 45, getText: item => item.network },
    PDF_TYPE_COLUMN,
    getPdfTransactionIdColumn(205),
    getPdfFeeColumn(60),
    getPdfAddressColumn(160),
    getPdfAmountColumn(60),
];

export const preparePdf = (
    data: ExportData,
    historicFiatRates?: RatesByTimestamps,
): TDocumentDefinitions => {
    const columns = data.symbol === undefined ? PDF_WALLET_COLUMNS : PDF_ACCOUNT_COLUMNS;
    const content = prepareContent(data, historicFiatRates);
    const lines = content.map(item => columns.map(column => column.getText(item)));

    return {
        pageOrientation: 'landscape',
        header: [
            {
                columns: [
                    {
                        text:
                            data.symbol === undefined
                                ? data.name
                                : `${data.name} (${data.symbol.toUpperCase()})`,
                        fontSize: 18,
                        bold: true,
                        alignment: 'left',
                        margin: [39, 12, 0, 0],
                    },
                    {
                        image: `data:image/png;base64,${trezorLogo}`,
                        width: 140,
                        alignment: 'right',
                        margin: [0, 10, 25, 0],
                    },
                ],
            },
        ],
        footer: (page: number, count: number) => [
            {
                text: `${page} of ${count}`,
                fontSize: 8,
                alignment: 'right',
                margin: [0, 6, 50, 0],
            },
        ],
        content: [
            {
                table: {
                    widths: columns.map(column => column.width),
                    headerRows: 1,
                    body: [columns.map(column => column.title), ...lines],
                },
                fontSize: 8,
            },
        ],
    };
};

export const prepareJson = ({ symbol, transactions }: ExportData) =>
    JSON.stringify(
        symbol === undefined
            ? {
                  transactions: transactions.map(({ transaction, accountName }) => ({
                      accountName,
                      ...formatAmounts(transaction.symbol)(transaction),
                  })),
              }
            : {
                  coin: symbol,
                  transactions: transactions.map(({ transaction }) =>
                      formatAmounts(transaction.symbol)(transaction),
                  ),
              },
        null,
        2,
    );

export const formatData = async (data: ExportData, historicFiatRates?: RatesByTimestamps) => {
    switch (data.type) {
        case 'csv': {
            const csv = prepareCsv(data, historicFiatRates);

            return new Blob([csv], { type: 'text/csv;charset=utf-8' });
        }
        case 'pdf': {
            const pdfLayout = preparePdf(data, historicFiatRates);
            const pdfMake = await loadPdfMake();
            const pdf = await makePdf(pdfLayout, pdfMake);

            return pdf;
        }
        case 'json': {
            return new Blob([prepareJson(data)], { type: 'text/json;charset=utf-8' });
        }
        // no default
    }
};

export const getExportedFileName = (accountName: string, type: ExportFileType) => {
    const accountNameSanitized = accountName
        .slice(0, 240) // limit the file name length
        .replace(/[^a-z0-9]/gi, '_') // replace any special character by _ symbol
        .concat('_') // add one _ at the end as separator from date
        .replace(/_{2,}/g, '_'); // prevent multiple __ in a row

    const currentDateTime = new Date();
    const date = format(currentDateTime, 'yyyyMMdd');
    const time = format(currentDateTime, 'HHmmss');

    return `${accountNameSanitized}${date}T${time}.${type}`;
};
