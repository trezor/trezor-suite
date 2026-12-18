import { createMockDeps } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';
import { ok } from '@trezor/type-utils';

import {
    type FetchReferralProgramDeps,
    createFetchReferralProgram,
} from './createFetchReferralProgram';
import { type ReferralProgram } from './referAFriendSchemas';
import { referAFriendActions } from './referAFriendSlice';

const program: ReferralProgram = {
    fiatCurrency: 'USD',
    rewardAmount: 20,
    friendDiscountPercentage: 10,
    minimumOrderAmount: 49,
    redemptionLimit: 50,
    termsUrl: 'https://trezor.io/terms-of-use#refer-a-friend',
};

const setup = (payload: unknown) => {
    const { dispatch, actions } = createMockDispatch({ getState: () => ({}) });
    const deps: FetchReferralProgramDeps = {
        dispatch,
        ...createMockDeps<Pick<FetchReferralProgramDeps, 'referralApiFetch'>>({
            referralApiFetch: () => Promise.resolve(ok(payload)),
        }),
    };

    return { actions, fetchReferralProgram: createFetchReferralProgram(deps) };
};

let consoleErrorSpy: jest.SpyInstance;

beforeEach(() => {
    // Invalid API responses are reported to Sentry via console.error, keep it out of the test output.
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    consoleErrorSpy.mockRestore();
});

describe('fetchReferralProgram', () => {
    it('stores the loaded program', async () => {
        const { actions, fetchReferralProgram } = setup(program);

        await fetchReferralProgram();

        expect(actions).toContainEqual(referAFriendActions.programLoaded(program));
        expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('fails on an invalid program response', async () => {
        const { actions, fetchReferralProgram } = setup({ ...program, rewardAmount: '20' });

        await fetchReferralProgram();

        expect(actions).toContainEqual(
            referAFriendActions.programFailed({ message: 'Invalid program response' }),
        );
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.any(String), expect.anything());
    });

    it('accepts terms on a trezor.io subdomain', async () => {
        const subdomainProgram = { ...program, termsUrl: 'https://shop.trezor.io/terms' };
        const { actions, fetchReferralProgram } = setup(subdomainProgram);

        await fetchReferralProgram();

        expect(actions).toContainEqual(referAFriendActions.programLoaded(subdomainProgram));
        expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it.each([
        'https://trezor.io.example.com/terms',
        'https://eviltrezor.io/terms',
        'https://trezor.io@example.com/terms',
        'https://example.com\\@trezor.io/terms',
        'javascript://trezor.io/%0aalert(1)',
        'http://trezor.io/terms',
        'not a url',
    ])('fails on terms outside https://trezor.io: %s', async termsUrl => {
        const { actions, fetchReferralProgram } = setup({ ...program, termsUrl });

        await fetchReferralProgram();

        expect(actions).toContainEqual(
            referAFriendActions.programFailed({ message: 'Invalid program response' }),
        );
        expect(consoleErrorSpy).toHaveBeenCalledWith(expect.any(String), expect.anything());
    });
});
