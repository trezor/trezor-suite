import { createMockDispatch } from '@trezor/redux-utils/mocks';

import {
    type PostOnboardingInitThunkDeps,
    type PostOnboardingInitThunkState,
    postOnboardingInitThunk,
} from './postOnboardingInitThunk';

type MockRejectWithValueThunkApi = {
    rejectWithValue: (error: string) => unknown;
};

const mockSelectActiveKillswitchMessage = jest.fn();
const mockSelectBaseCurrency = jest.fn(() => 'usd');
const mockConnectInit = jest.fn();
const mockConnectAccountBackends = jest.fn();
const mockPeriodicCheckTokenDefinitions = jest.fn();
const mockPeriodicFetchFiatRates = jest.fn();
const mockWalletConnectInit = jest.fn();
let mockConnectInitShouldReject = false;
let mockConnectAccountBackendsShouldReject = false;

jest.mock('@suite-common/connect-init', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        connectInitThunk: createThunk(
            '@test/connectInit',
            (_: void, { rejectWithValue }: MockRejectWithValueThunkApi) => {
                mockConnectInit();

                return mockConnectInitShouldReject
                    ? rejectWithValue('connect-init-error')
                    : undefined;
            },
        ),
    };
});

jest.mock('@suite-common/message-system', () => ({
    selectActiveKillswitchMessage: () => mockSelectActiveKillswitchMessage(),
}));

jest.mock('@suite-common/token-definitions', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        periodicCheckTokenDefinitionsThunk: createThunk('@test/periodicCheckTokenDefinitions', () =>
            mockPeriodicCheckTokenDefinitions(),
        ),
    };
});

jest.mock('@suite-common/wallet-core', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        connectAccountBackendsThunk: createThunk(
            '@test/connectAccountBackends',
            (_: void, { rejectWithValue }: MockRejectWithValueThunkApi) => {
                mockConnectAccountBackends();

                return mockConnectAccountBackendsShouldReject
                    ? rejectWithValue('account-backends-error')
                    : undefined;
            },
        ),
        periodicFetchFiatRatesThunk: createThunk(
            '@test/periodicFetchFiatRates',
            (payload: unknown) => mockPeriodicFetchFiatRates(payload),
        ),
        selectBaseCurrency: () => mockSelectBaseCurrency(),
    };
});

jest.mock('@suite-common/walletconnect', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        walletConnectInitThunk: createThunk('@test/walletConnectInit', () =>
            mockWalletConnectInit(),
        ),
    };
});

const runThunk = () => {
    const getState = jest.fn<PostOnboardingInitThunkState, []>();
    const { dispatch } = createMockDispatch<
        PostOnboardingInitThunkState,
        PostOnboardingInitThunkDeps
    >({ getState });

    return dispatch(postOnboardingInitThunk());
};

const expectFollowUpServicesToHaveStarted = () => {
    expect(mockPeriodicCheckTokenDefinitions).toHaveBeenCalledTimes(1);
    expect(mockPeriodicFetchFiatRates).toHaveBeenCalledWith({
        rateType: 'current',
        localCurrency: 'usd',
    });
    expect(mockWalletConnectInit).toHaveBeenCalledTimes(1);
};

describe(postOnboardingInitThunk.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, 'error').mockImplementation(() => undefined);
        mockSelectActiveKillswitchMessage.mockReturnValue(undefined);
        mockConnectInitShouldReject = false;
        mockConnectAccountBackendsShouldReject = false;
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('disables initialization when the app-wide killswitch is active', async () => {
        mockSelectActiveKillswitchMessage.mockReturnValue({});

        await runThunk();

        expect(mockConnectInit).not.toHaveBeenCalled();
        expect(mockConnectAccountBackends).not.toHaveBeenCalled();
        expect(mockPeriodicCheckTokenDefinitions).not.toHaveBeenCalled();
        expect(mockPeriodicFetchFiatRates).not.toHaveBeenCalled();
        expect(mockWalletConnectInit).not.toHaveBeenCalled();
    });

    it('starts Connect, the account backends and follow-up services', async () => {
        await runThunk();

        expect(mockConnectInit).toHaveBeenCalledTimes(1);
        expect(mockConnectAccountBackends).toHaveBeenCalledTimes(1);
        expectFollowUpServicesToHaveStarted();
        expect(console.error).not.toHaveBeenCalled();
    });

    it('connects the account backends when Connect fails', async () => {
        mockConnectInitShouldReject = true;

        await runThunk();

        expect(mockConnectAccountBackends).toHaveBeenCalledTimes(1);
        expectFollowUpServicesToHaveStarted();
        expect(console.error).toHaveBeenCalledTimes(1);
    });

    it('reports account backends failure', async () => {
        mockConnectAccountBackendsShouldReject = true;

        await runThunk();

        expect(console.error).toHaveBeenCalledTimes(1);
    });
});
