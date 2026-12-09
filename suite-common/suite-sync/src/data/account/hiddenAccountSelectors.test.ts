import { type SuiteSyncAccount, createSuiteSyncAccountId } from '@suite-common/suite-sync-storage';
import { type Account, asAccountDescriptor } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type StaticSessionId, asWalletDescriptor } from '@trezor/device-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type SuiteSyncDataRootState } from '../suiteSyncDataReducer';
import {
    NO_HIDDEN_ACCOUNT_IDS,
    filterOutHiddenAccounts,
    filterOutHiddenAccountsIfAnyShown,
    getIsAccountHidden,
    selectSuiteSyncHiddenAccountIds,
} from './hiddenAccountSelectors';

const WALLET_DESCRIPTOR = asWalletDescriptor('selectedWallet');
const DEVICE_STATIC_SESSION_ID: StaticSessionId = 'selectedWallet@deviceId:0';

const createAccount = (descriptor: string) =>
    mockWalletAccount({
        symbol: asNetworkSymbol('btc'),
        descriptor: asAccountDescriptor(descriptor),
        deviceState: DEVICE_STATIC_SESSION_ID,
    });

const taprootAccount = createAccount('taproot');
const segwitAccount = createAccount('segwit');
const legacyAccount = createAccount('legacy');

const createSuiteSyncAccount = (
    account: Account,
    isHidden: SuiteSyncAccount['isHidden'],
): SuiteSyncAccount => ({
    id: createSuiteSyncAccountId(account.descriptor, account.symbol),
    accountDescriptor: account.descriptor,
    networkSymbol: account.symbol,
    label: 'Synced label',
    isHidden,
});

const createState = (suiteSyncAccounts: SuiteSyncAccount[]): SuiteSyncDataRootState => ({
    suiteSyncData: {
        wallets: {
            [WALLET_DESCRIPTOR]: {
                wallet: { walletDescriptor: WALLET_DESCRIPTOR, label: null },
                accounts: Object.fromEntries(
                    suiteSyncAccounts.map(suiteSyncAccount => [
                        suiteSyncAccount.id,
                        suiteSyncAccount,
                    ]),
                ),
                addresses: {},
                outputs: {},
            },
        },
    },
});

describe('selectSuiteSyncHiddenAccountIds', () => {
    it('collects only the accounts marked hidden, treating a missing flag as shown', () => {
        const state = createState([
            createSuiteSyncAccount(taprootAccount, true),
            createSuiteSyncAccount(segwitAccount, false),
            createSuiteSyncAccount(legacyAccount, null),
        ]);

        const hiddenAccountIds = selectSuiteSyncHiddenAccountIds(state, DEVICE_STATIC_SESSION_ID);

        expect([...hiddenAccountIds]).toEqual([
            createSuiteSyncAccountId(taprootAccount.descriptor, taprootAccount.symbol),
        ]);
    });

    it('returns the shared empty set when nothing is hidden or the wallet has no synced data', () => {
        const stateWithoutHidden = createState([createSuiteSyncAccount(segwitAccount, false)]);
        const emptyState: SuiteSyncDataRootState = { suiteSyncData: { wallets: {} } };

        expect(selectSuiteSyncHiddenAccountIds(stateWithoutHidden, DEVICE_STATIC_SESSION_ID)).toBe(
            NO_HIDDEN_ACCOUNT_IDS,
        );
        expect(selectSuiteSyncHiddenAccountIds(emptyState, DEVICE_STATIC_SESSION_ID)).toBe(
            NO_HIDDEN_ACCOUNT_IDS,
        );
        expect(selectSuiteSyncHiddenAccountIds(stateWithoutHidden, null)).toBe(
            NO_HIDDEN_ACCOUNT_IDS,
        );
    });
});

describe(filterOutHiddenAccounts.name, () => {
    it('leaves out hidden accounts and keeps the order of the rest', () => {
        const state = createState([createSuiteSyncAccount(segwitAccount, true)]);
        const hiddenAccountIds = selectSuiteSyncHiddenAccountIds(state, DEVICE_STATIC_SESSION_ID);

        expect(
            filterOutHiddenAccounts(
                [taprootAccount, segwitAccount, legacyAccount],
                hiddenAccountIds,
            ),
        ).toEqual([taprootAccount, legacyAccount]);
        expect(getIsAccountHidden(segwitAccount, hiddenAccountIds)).toBe(true);
        expect(getIsAccountHidden(taprootAccount, hiddenAccountIds)).toBe(false);
    });

    it('returns the same array when nothing is hidden, so memoized consumers keep their result', () => {
        const accounts = [taprootAccount, segwitAccount];

        expect(filterOutHiddenAccounts(accounts, NO_HIDDEN_ACCOUNT_IDS)).toBe(accounts);
    });
});

describe(filterOutHiddenAccountsIfAnyShown.name, () => {
    it('leaves out hidden accounts while another account is shown', () => {
        const state = createState([createSuiteSyncAccount(taprootAccount, true)]);
        const hiddenAccountIds = selectSuiteSyncHiddenAccountIds(state, DEVICE_STATIC_SESSION_ID);

        expect(
            filterOutHiddenAccountsIfAnyShown([taprootAccount, segwitAccount], hiddenAccountIds),
        ).toEqual([segwitAccount]);
    });

    it('keeps every account when all of them are hidden', () => {
        const state = createState([
            createSuiteSyncAccount(taprootAccount, true),
            createSuiteSyncAccount(segwitAccount, true),
        ]);
        const hiddenAccountIds = selectSuiteSyncHiddenAccountIds(state, DEVICE_STATIC_SESSION_ID);
        const accounts = [taprootAccount, segwitAccount];

        expect(filterOutHiddenAccountsIfAnyShown(accounts, hiddenAccountIds)).toBe(accounts);
    });
});
