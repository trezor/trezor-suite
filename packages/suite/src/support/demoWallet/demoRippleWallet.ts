import { type AccountInfo } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { transformRippleTransaction } from '@trezor/network-ripple/constants';
import { type AccountTxTransaction } from '@trezor/network-ripple/types';

import { type DemoWalletAccount, createDemoWalletAccount } from './createDemoWalletAccount';
import { DEMO_COUNTERPARTIES, DEMO_RIPPLE_ADDRESS } from './demoWalletAddresses';
import { createDemoHash, getDemoBlockHeight, getDemoTimestamp } from './demoWalletFixtureUtils';

const RIPPLE = asNetworkSymbol('xrp');

// The XRP Ledger counts seconds from the start of the year 2000.
const RIPPLE_EPOCH_OFFSET = 946_684_800;
const DROPS_PER_XRP = 1_000_000;
const FEE_DROPS = 12;
// The base reserve and the reserve of the one trust line the account owns.
const RESERVE_DROPS = 1_200_000;

const RECEIVED_DROPS = 120 * DROPS_PER_XRP;
const SENT_DROPS = 15 * DROPS_PER_XRP;
const BALANCE_DROPS = RECEIVED_DROPS - SENT_DROPS - 2 * FEE_DROPS;

type RippleTransactionJson = NonNullable<AccountTxTransaction['tx_json']>;

type DemoRippleTransaction = {
    hash: string;
    transaction: RippleTransactionJson;
};

type GetLedgerFieldsParams = {
    seed: string;
    timestamp: number;
    sequence: number;
};

const getLedgerFields = ({ seed, timestamp, sequence }: GetLedgerFieldsParams) => ({
    Fee: FEE_DROPS.toString(),
    Flags: 0,
    Sequence: sequence,
    SigningPubKey: `03${createDemoHash(`${seed}-key`)}`.toUpperCase(),
    TxnSignature: `3044${createDemoHash(`${seed}-signature`)}`.toUpperCase(),
    date: timestamp - RIPPLE_EPOCH_OFFSET,
    ledger_index: getDemoBlockHeight('xrp', timestamp),
});

type CreateRipplePaymentParams = GetLedgerFieldsParams & {
    from: string;
    to: string;
    drops: number;
    destinationTag?: number;
};

const createRipplePayment = ({
    from,
    to,
    drops,
    destinationTag,
    ...ledgerFields
}: CreateRipplePaymentParams): DemoRippleTransaction => ({
    hash: createDemoHash(ledgerFields.seed).toUpperCase(),
    transaction: {
        TransactionType: 'Payment',
        Account: from,
        Destination: to,
        DestinationTag: destinationTag,
        Amount: drops.toString(),
        // The amount as the second version of the API names it, which is the one Suite asks for.
        DeliverMax: drops.toString(),
        ...getLedgerFields(ledgerFields),
    },
});

const RIPPLE_TRANSACTIONS: DemoRippleTransaction[] = [
    createRipplePayment({
        seed: 'xrp-received-1',
        timestamp: getDemoTimestamp({ day: 6, hour: 10, minute: 0 }),
        sequence: 91_204_417,
        from: DEMO_COUNTERPARTIES.rippleOther,
        to: DEMO_RIPPLE_ADDRESS,
        drops: RECEIVED_DROPS,
    }),
    // F21: Suite only reads payments, so a trust line the account set up has no type.
    {
        hash: createDemoHash('F21').toUpperCase(),
        transaction: {
            TransactionType: 'TrustSet',
            Account: DEMO_RIPPLE_ADDRESS,
            LimitAmount: {
                currency: 'USD',
                issuer: DEMO_COUNTERPARTIES.rippleOther,
                value: '1000',
            },
            ...getLedgerFields({
                seed: 'F21',
                timestamp: getDemoTimestamp({ day: 19, hour: 12, minute: 30 }),
                sequence: 105_098_112,
            }),
        },
    },
    createRipplePayment({
        seed: 'xrp-sent-1',
        timestamp: getDemoTimestamp({ day: 26, hour: 8, minute: 55 }),
        sequence: 105_098_113,
        from: DEMO_RIPPLE_ADDRESS,
        to: DEMO_COUNTERPARTIES.rippleOther,
        drops: SENT_DROPS,
        destinationTag: 20_260_726,
    }),
];

export const createDemoRippleAccounts = (): DemoWalletAccount[] => {
    const accountInfo: AccountInfo = {
        descriptor: DEMO_RIPPLE_ADDRESS,
        balance: BALANCE_DROPS.toString(),
        availableBalance: (BALANCE_DROPS - RESERVE_DROPS).toString(),
        empty: false,
        history: {
            // The ledger does not tell how many transactions an account has.
            total: -1,
            unconfirmed: 0,
            transactions: RIPPLE_TRANSACTIONS.map(({ hash, transaction }) =>
                transformRippleTransaction(
                    hash,
                    transaction,
                    { AffectedNodes: [], TransactionIndex: 0, TransactionResult: 'tesSUCCESS' },
                    DEMO_RIPPLE_ADDRESS,
                ),
            ),
        },
        misc: {
            sequence: 105_098_114,
            reserve: RESERVE_DROPS.toString(),
        },
    };

    return [
        createDemoWalletAccount({
            symbol: RIPPLE,
            index: 0,
            path: "m/44'/144'/0'/0/0",
            accountType: 'normal',
            accountInfo,
        }),
    ];
};
