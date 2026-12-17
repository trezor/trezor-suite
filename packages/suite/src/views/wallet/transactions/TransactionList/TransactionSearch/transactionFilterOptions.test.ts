import { TRANSACTION_DISPLAY_KINDS } from '@suite-common/wallet-core';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type TransactionFilterOption } from '#src/utils/wallet/transactionFilters';

import {
    type TransactionFilterOptions,
    findTransactionFilterOption,
    getOfferedTransactionDisplayKinds,
    getOfferedTransactionFilterKinds,
    getOfferedTransactionFilterStatuses,
} from './transactionFilterOptions';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');

const bitcoinOption: TransactionFilterOption = {
    filter: { kind: 'network', networkSymbol: BTC },
    label: 'Bitcoin',
};
const ethereumOption: TransactionFilterOption = {
    filter: { kind: 'network', networkSymbol: ETH },
    label: 'Ethereum',
};
const accountOption: TransactionFilterOption = {
    filter: { kind: 'account', accountKey: mockAccountKey() },
    label: 'Bitcoin #1',
};
const sentOption: TransactionFilterOption = {
    filter: { kind: 'type', displayKind: 'sent' },
    label: 'Sent',
};

const NO_OPTIONS: TransactionFilterOptions = {
    account: [],
    network: [],
    asset: [],
    type: [],
    status: [],
    date: [],
    labelled: [],
};

describe(getOfferedTransactionDisplayKinds.name, () => {
    it('offers a Bitcoin-like list only what such a transaction can be', () => {
        expect(getOfferedTransactionDisplayKinds(['bitcoin'])).toEqual([
            'received',
            'sent',
            'sentToSelf',
            'coinjoin',
            'unknown',
        ]);
    });

    it('offers an EVM list its contract and staking kinds, but none of another network', () => {
        const kinds = getOfferedTransactionDisplayKinds(['ethereum']);

        expect(kinds).toEqual(
            expect.arrayContaining(['swap', 'wrap', 'approve', 'stake', 'contractCall', 'failed']),
        );
        expect(kinds).not.toContain('coinjoin');
        expect(kinds).not.toContain('stellarOperation');
        expect(kinds).not.toContain('vote');
    });

    it('offers a list across every network everything, in the order of the classifier', () => {
        expect(
            getOfferedTransactionDisplayKinds([
                'bitcoin',
                'ethereum',
                'cardano',
                'solana',
                'stellar',
                'tron',
                'ripple',
            ]),
        ).toEqual(TRANSACTION_DISPLAY_KINDS);
    });
});

describe(getOfferedTransactionFilterStatuses.name, () => {
    it('leaves the failed status out where no transaction can fail', () => {
        expect(
            getOfferedTransactionFilterStatuses(getOfferedTransactionDisplayKinds(['bitcoin'])),
        ).toEqual(['pending', 'confirmed']);
        expect(
            getOfferedTransactionFilterStatuses(getOfferedTransactionDisplayKinds(['ethereum'])),
        ).toEqual(['pending', 'confirmed', 'failed']);
    });
});

describe(getOfferedTransactionFilterKinds.name, () => {
    it('leaves out a kind with nothing to choose, and an account or network alone', () => {
        expect(
            getOfferedTransactionFilterKinds({
                ...NO_OPTIONS,
                account: [accountOption],
                network: [bitcoinOption],
                type: [sentOption],
            }),
        ).toEqual(['type']);
    });

    it('offers accounts and networks once there are several', () => {
        expect(
            getOfferedTransactionFilterKinds({
                ...NO_OPTIONS,
                network: [bitcoinOption, ethereumOption],
                type: [sentOption],
            }),
        ).toEqual(['network', 'type']);
    });
});

describe(findTransactionFilterOption.name, () => {
    const options = { ...NO_OPTIONS, network: [bitcoinOption, ethereumOption] };

    it('finds the option that names a filter', () => {
        expect(findTransactionFilterOption(options, { kind: 'network', networkSymbol: ETH })).toBe(
            ethereumOption,
        );
    });

    it('finds none for a filter that is not offered', () => {
        expect(
            findTransactionFilterOption(options, { kind: 'type', displayKind: 'sent' }),
        ).toBeUndefined();
    });
});
