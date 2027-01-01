import { createMockDeps } from '@trezor/dependency-injection';
import { asWalletDescriptor } from '@trezor/device-utils';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { type Result, err, ok } from '@trezor/type-utils';

import { type ReferralApiFetchParams } from './api/createReferralApiFetch';
import {
    type SyncReferralAccountDeps,
    createSyncReferralAccount,
} from './createSyncReferralAccount';
import { type ReferralAccount, type ReferralVoucher } from './referAFriendSchemas';
import { referAFriendActions } from './referAFriendSlice';
import { type ReferralError } from './referAFriendTypes';
import { mockReferralKey as referralKey } from '../mocks/mockReferralWallet';

const WALLET_DESCRIPTOR = asWalletDescriptor('standard');
const activeAccount: ReferralAccount = {
    status: 'active',
    joinedAt: '2026-09-02T10:00:00Z',
    code: 'K7M2Q9WX',
    shareUrl: 'https://trezor.io/ref/K7M2Q9WX',
    redemptionCount: 1,
    redemptionPeriodResetsAt: '2027-01-01',
};

const accountWithoutCode = (status: 'none' | 'left' | 'suspended'): ReferralAccount => ({
    status,
    joinedAt: null,
    code: null,
    shareUrl: null,
    redemptionCount: null,
    redemptionPeriodResetsAt: null,
});

const availableVoucher: ReferralVoucher = {
    code: 'TREF-8K2M-X9P4',
    status: 'available',
    amount: 20,
    fiatCurrency: 'USD',
    orderPaidAt: '2026-09-15T15:30:00Z',
    availableAt: '2026-10-15T00:00:00Z',
    expiresAt: '2027-10-15T00:00:00Z',
    usedAt: null,
};

const vouchers = [availableVoucher];

type ApiResponses = Partial<Record<string, Result<unknown, ReferralError>>>;

const getRequestName = (params: ReferralApiFetchParams) => `${params.method} ${params.endpoint}`;

type SetupParams = { apiResponses: ApiResponses };

const setup = ({ apiResponses }: SetupParams) => {
    const { dispatch, actions } = createMockDispatch({ getState: () => ({}) });
    const deps = createMockDeps<Omit<SyncReferralAccountDeps, 'dispatch'>>({
        referralApiFetch: params =>
            Promise.resolve(
                apiResponses[getRequestName(params)] ?? err({ message: 'Unexpected request' }),
            ),
        removeReferralKeyFromSession: () => {},
    });
    const getRequests = () =>
        deps.referralApiFetch.mock.calls.map(([params]) => getRequestName(params));

    return {
        actions,
        deps,
        getRequests,
        syncReferralAccount: createSyncReferralAccount({ ...deps, dispatch }),
    };
};

let consoleErrorSpy: jest.SpyInstance;

beforeEach(() => {
    // Invalid API responses are reported to Sentry via console.error, keep it out of the test output.
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    consoleErrorSpy.mockRestore();
});

describe('syncReferralAccount', () => {
    it('creates an account only on explicit join', async () => {
        const { syncReferralAccount, getRequests } = setup({
            apiResponses: {
                'GET v1/account': ok(accountWithoutCode('none')),
                'POST v1/account': ok(activeAccount),
                'GET v1/vouchers': ok({ vouchers: [] }),
            },
        });

        const result = await syncReferralAccount({
            mode: 'join',
            walletDescriptor: WALLET_DESCRIPTOR,
            referralKey,
            onReferralLinkAvailable: () => {},
        });
        expect(result).toEqual(ok(undefined));
        expect(getRequests()).toEqual(['GET v1/account', 'POST v1/account', 'GET v1/vouchers']);
    });

    it('announces an existing link before a voucher failure without creating another account', async () => {
        const failed = err({ message: 'Unavailable' });
        const { syncReferralAccount, getRequests } = setup({
            apiResponses: { 'GET v1/account': ok(activeAccount), 'GET v1/vouchers': failed },
        });
        const onReferralLinkAvailable = jest.fn();

        const result = await syncReferralAccount({
            mode: 'join',
            walletDescriptor: WALLET_DESCRIPTOR,
            referralKey,
            onReferralLinkAvailable,
        });
        expect(result).toEqual(failed);
        expect(onReferralLinkAvailable).toHaveBeenCalledTimes(1);
        expect(getRequests()).toEqual(['GET v1/account', 'GET v1/vouchers']);
    });

    it('loads an active account with vouchers and stores its link', async () => {
        const { actions, syncReferralAccount } = setup({
            apiResponses: {
                'GET v1/account': ok(activeAccount),
                'GET v1/vouchers': ok({ vouchers }),
            },
        });

        await syncReferralAccount({
            mode: 'refresh',
            walletDescriptor: WALLET_DESCRIPTOR,
            referralKey,
        });
        expect(actions).toContainEqual(
            referAFriendActions.setReferralLink({
                walletDescriptor: WALLET_DESCRIPTOR,
                code: activeAccount.code,
                shareUrl: activeAccount.shareUrl,
            }),
        );
        expect(actions).toContainEqual(
            referAFriendActions.accountLoaded({
                walletDescriptor: WALLET_DESCRIPTOR,
                account: activeAccount,
                vouchers,
            }),
        );
        expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('parses voucher amounts sent as decimal strings', async () => {
        const { actions, syncReferralAccount } = setup({
            apiResponses: {
                'GET v1/account': ok(activeAccount),
                'GET v1/vouchers': ok({ vouchers: [{ ...availableVoucher, amount: '20.50' }] }),
            },
        });

        await syncReferralAccount({
            mode: 'refresh',
            walletDescriptor: WALLET_DESCRIPTOR,
            referralKey,
        });
        expect(actions).toContainEqual(
            referAFriendActions.accountLoaded({
                walletDescriptor: WALLET_DESCRIPTOR,
                account: activeAccount,
                vouchers: [{ ...availableVoucher, amount: 20.5 }],
            }),
        );
        expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('reports an invalid account response but still loads it', async () => {
        const invalidAccount = { ...activeAccount, redemptionCount: '1' };
        const { actions, syncReferralAccount } = setup({
            apiResponses: {
                'GET v1/account': ok(invalidAccount),
                'GET v1/vouchers': ok({ vouchers }),
            },
        });

        await syncReferralAccount({
            mode: 'refresh',
            walletDescriptor: WALLET_DESCRIPTOR,
            referralKey,
        });
        expect(consoleErrorSpy).toHaveBeenCalledWith(
            'Referral API: invalid GET v1/account response (redemptionCount: invalid_type)',
        );
        // A plain action object, the action creator does not accept the invalid account type.
        expect(actions).toContainEqual({
            type: referAFriendActions.accountLoaded.type,
            payload: { walletDescriptor: WALLET_DESCRIPTOR, account: invalidAccount, vouchers },
        });
    });

    it('forgets the link but keeps the key when the backend does not know the account', async () => {
        const { actions, syncReferralAccount, deps, getRequests } = setup({
            apiResponses: { 'GET v1/account': ok(accountWithoutCode('none')) },
        });

        await syncReferralAccount({
            mode: 'refresh',
            walletDescriptor: WALLET_DESCRIPTOR,
            referralKey,
        });
        expect(actions).toContainEqual(
            referAFriendActions.setReferralLink({
                walletDescriptor: WALLET_DESCRIPTOR,
                code: null,
                shareUrl: null,
            }),
        );
        expect(actions).not.toContainEqual(
            referAFriendActions.removeReferralWallet({ walletDescriptor: WALLET_DESCRIPTOR }),
        );
        expect(getRequests()).toEqual(['GET v1/account']);
        expect(deps.removeReferralKeyFromSession).not.toHaveBeenCalled();
        expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it.each(['left', 'suspended'] as const)(
        'forgets the link and key for a %s account',
        async status => {
            const { actions, syncReferralAccount, deps } = setup({
                apiResponses: { 'GET v1/account': ok(accountWithoutCode(status)) },
            });

            await syncReferralAccount({
                mode: 'refresh',
                walletDescriptor: WALLET_DESCRIPTOR,
                referralKey,
            });

            expect(actions).toContainEqual(
                referAFriendActions.removeReferralWallet({ walletDescriptor: WALLET_DESCRIPTOR }),
            );
            expect(deps.removeReferralKeyFromSession).toHaveBeenCalledWith(WALLET_DESCRIPTOR);
            expect(consoleErrorSpy).not.toHaveBeenCalled();
        },
    );

    it('stores the error when the account cannot be loaded', async () => {
        const error: ReferralError = {
            message: 'Request failed with status 429',
            httpStatus: 429,
            code: 'rateLimited',
        };
        const { actions, syncReferralAccount } = setup({
            apiResponses: { 'GET v1/account': err(error) },
        });

        await syncReferralAccount({
            mode: 'refresh',
            walletDescriptor: WALLET_DESCRIPTOR,
            referralKey,
        });
        expect(actions).toContainEqual(
            referAFriendActions.accountFailed({ walletDescriptor: WALLET_DESCRIPTOR, error }),
        );
    });
});
