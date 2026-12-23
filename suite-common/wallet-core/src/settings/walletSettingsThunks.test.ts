import { mockNetworksState } from '@suite-common/networks/mocks';
import { createTestCompositionRoot, wireEnabledNetworksMock } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { isNative } from '@trezor/env-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { changeCoinVisibilityEvent, changeNetworks } from './walletSettingsActions';
import { initialWalletSettingsState, prepareWalletSettingsReducer } from './walletSettingsReducer';
import {
    type ChangeEvmAccountVisibilityThunkState,
    changeCoinVisibilityThunk,
    changeEvmAccountVisibilityThunk,
} from './walletSettingsThunks';
import { accountsActions } from '../accounts/accountsActions';
import { blockchainInitialState } from '../blockchain/blockchainReducer';

jest.mock('@trezor/env-utils', () => ({
    ...jest.requireActual('@trezor/env-utils'),
    isNative: jest.fn(() => false),
}));

const btc = asNetworkSymbol('btc');
const eth = asNetworkSymbol('eth');
const base = asNetworkSymbol('base');
const pol = asNetworkSymbol('pol');
const etc = asNetworkSymbol('etc');
const tsep = asNetworkSymbol('tsep');
const supported = [btc, eth, base, pol, etc, tsep];

const settingsReducer = prepareWalletSettingsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadWalletSettings: mockReducer() },
});

const setup = (enabledNetworks: typeof supported, accounts: Account[] = []) => {
    const { updateConnectSettings } = wireEnabledNetworksMock();
    const initialState: ChangeEvmAccountVisibilityThunkState = {
        device: { devices: [], selectedDevice: undefined, buttonRequestsByPath: {} },
        networks: mockNetworksState(supported),
        persistentDeviceData: { devices: [] },
        wallet: {
            accounts,
            settings: { ...initialWalletSettingsState, enabledNetworks },
            blockchain: blockchainInitialState,
            discovery: {},
        },
    };
    const { store } = createTestCompositionRoot<void, ChangeEvmAccountVisibilityThunkState>({
        reducer: (state = initialState, action) => ({
            ...state,
            wallet: { ...state.wallet, settings: settingsReducer(state.wallet.settings, action) },
        }),
    }).services;

    return { dispatch: store.dispatch, actions: store.getActions(), updateConnectSettings };
};

describe('EVM account activation', () => {
    it('enables all missing mainnets together before a device is selected', async () => {
        const { dispatch, actions, updateConnectSettings } = setup([btc, eth]);

        await dispatch(changeEvmAccountVisibilityThunk({ shouldBeVisible: true })).unwrap();

        expect(actions.filter(changeNetworks.match)).toEqual([
            changeNetworks([btc, eth, base, pol], supported),
        ]);
        expect(updateConnectSettings).toHaveBeenCalledTimes(1);
        expect(updateConnectSettings).toHaveBeenCalledWith({
            enabledNetworks: [{ coin: 'base' }, { coin: 'pol' }],
        });
        expect(actions.filter(changeCoinVisibilityEvent.match)).toEqual([
            changeCoinVisibilityEvent({ symbol: base, shouldBeVisible: true }),
            changeCoinVisibilityEvent({ symbol: pol, shouldBeVisible: true }),
        ]);
    });

    it('does nothing when all supported networks are already active', async () => {
        const { dispatch, actions, updateConnectSettings } = setup(supported);

        await dispatch(changeEvmAccountVisibilityThunk({ shouldBeVisible: true })).unwrap();

        expect(actions.filter(changeNetworks.match)).toEqual([]);
        expect(updateConnectSettings).not.toHaveBeenCalled();
    });

    it('enables all EVM networks from a single-network request and rolls back the group', async () => {
        const ethereum = mockWalletAccount({ symbol: eth });
        const baseAccount = mockWalletAccount({ symbol: base });
        const { dispatch, actions, updateConnectSettings } = setup(
            [btc],
            [ethereum, baseAccount, mockWalletAccount({ symbol: btc })],
        );

        await dispatch(changeCoinVisibilityThunk({ symbol: base, shouldBeVisible: true })).unwrap();
        await dispatch(
            changeCoinVisibilityThunk({ symbol: base, shouldBeVisible: false }),
        ).unwrap();

        expect(actions.filter(changeNetworks.match)).toEqual([
            changeNetworks([btc, eth, base, pol], supported),
            changeNetworks([btc], supported),
        ]);
        expect(updateConnectSettings).toHaveBeenCalledTimes(1);
        expect(updateConnectSettings).toHaveBeenCalledWith({
            enabledNetworks: [{ coin: 'eth' }, { coin: 'base' }, { coin: 'pol' }],
        });
        expect(actions.filter(accountsActions.removeAccount.match)).toEqual([
            accountsActions.removeAccount([ethereum, baseAccount]),
        ]);
    });

    it('keeps activation scoped to one network on mobile', async () => {
        const { dispatch, actions, updateConnectSettings } = setup([btc]);
        jest.mocked(isNative).mockReturnValueOnce(true);

        await dispatch(changeCoinVisibilityThunk({ symbol: base, shouldBeVisible: true })).unwrap();

        expect(actions.filter(changeNetworks.match)).toEqual([
            changeNetworks([btc, base], supported),
        ]);
        expect(updateConnectSettings).toHaveBeenCalledWith({ enabledNetworks: [{ coin: 'base' }] });
    });

    it('leaves testnets, Ethereum Classic and other families enabled independently', async () => {
        const { dispatch, actions, updateConnectSettings } = setup(supported);

        await dispatch(changeEvmAccountVisibilityThunk({ shouldBeVisible: false })).unwrap();

        expect(actions.filter(changeNetworks.match)).toEqual([
            changeNetworks([btc, etc, tsep], supported),
        ]);
        expect(updateConnectSettings).not.toHaveBeenCalled();
    });
});
