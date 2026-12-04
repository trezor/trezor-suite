import { createMockDispatch } from '@trezor/redux-utils/mocks';

import {
    type PostOnboardingInitThunkDeps,
    type PostOnboardingInitThunkState,
    postOnboardingInitThunk,
} from './postOnboardingInitThunk';

const mockSelectActiveKillswitchMessage = jest.fn();
const mockSelectBaseCurrency = jest.fn(() => 'usd');
const mockConnectAndBlockchainInit = jest.fn();
const mockPeriodicCheckTokenDefinitions = jest.fn();
const mockInitStakeData = jest.fn();
const mockPeriodicFetchFiatRates = jest.fn();
const mockWalletConnectInit = jest.fn();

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
        initStakeDataThunk: createThunk('@test/initStakeData', () => mockInitStakeData()),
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

jest.mock('./connectAndBlockchainInitThunk', () => {
    const { createThunk } = jest.requireActual('@trezor/redux-utils');

    return {
        connectAndBlockchainInitThunk: createThunk('@test/connectAndBlockchainInit', () =>
            mockConnectAndBlockchainInit(),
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
    expect(mockInitStakeData).toHaveBeenCalledTimes(1);
    expect(mockPeriodicFetchFiatRates).toHaveBeenCalledWith({
        rateType: 'current',
        localCurrency: 'usd',
    });
    expect(mockWalletConnectInit).toHaveBeenCalledTimes(1);
};

describe(postOnboardingInitThunk.name, () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockSelectActiveKillswitchMessage.mockReturnValue(undefined);
    });

    it('disables initialization when the app-wide killswitch is active', async () => {
        mockSelectActiveKillswitchMessage.mockReturnValue({});

        await runThunk();

        expect(mockConnectAndBlockchainInit).not.toHaveBeenCalled();
        expect(mockPeriodicCheckTokenDefinitions).not.toHaveBeenCalled();
        expect(mockInitStakeData).not.toHaveBeenCalled();
        expect(mockPeriodicFetchFiatRates).not.toHaveBeenCalled();
        expect(mockWalletConnectInit).not.toHaveBeenCalled();
    });

    it('starts follow-up services after Connect and blockchain initialization', async () => {
        await runThunk();

        expect(mockConnectAndBlockchainInit).toHaveBeenCalledTimes(1);
        expectFollowUpServicesToHaveStarted();
    });
});
