import { selectWalletAssetKey } from '@suite-common/assets';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { asDeviceKey } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { type TokenAddress } from '@suite-common/tokens';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type StaticSessionId } from '@trezor/device-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { selectStellarContractTokenWatchingAccounts } from './selectStellarContractTokenWatchingAccounts';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const DEVICE_KEY = asDeviceKey('device-key');

const DEVICE_STATE = '1stTestnetAddress@device_id:0' as StaticSessionId;

const XLM = asNetworkSymbol('xlm');

const CONTRACT_TOKEN = 'CBIJBDNZNF4X35BJ4FFZWCDBSCKOP5NB4PLG4SNENRMLAPYG4P5FM6VN' as TokenAddress;
const OTHER_CONTRACT_TOKEN =
    'CC2RBGYNCFBCVENIDL5BFBWPH4OUZM2UA3OD2K2N54GLMWCC4KWPVAGO' as TokenAddress;

const contractToken = (contract: TokenAddress) =>
    mockAccountToken({ contract, balance: '10', standard: 'STELLAR-CONTRACT' });

const watchingAccount = mockWalletAccount({
    symbol: XLM,
    descriptor: asAccountDescriptor('watchingAccount'),
    tokens: [contractToken(CONTRACT_TOKEN), contractToken(OTHER_CONTRACT_TOKEN)],
});
const holdingAccount = mockWalletAccount({
    symbol: XLM,
    index: 1,
    descriptor: asAccountDescriptor('holdingAccount'),
    tokens: [contractToken(CONTRACT_TOKEN)],
});

const state: MockSuiteState = {
    ...mockInitialAppState,
    networks: mockNetworksState([XLM]),
    device: {
        ...mockInitialAppState.device,
        selectedDevice: mockSuiteDevice({
            key: DEVICE_KEY,
            state: { staticSessionId: DEVICE_STATE },
        }),
    },
    wallet: {
        ...mockInitialAppState.wallet,
        accounts: [watchingAccount, holdingAccount],
        stellarContractTokens: { [watchingAccount.key]: [CONTRACT_TOKEN] },
        settings: {
            ...mockInitialAppState.wallet.settings,
            enabledNetworks: [XLM],
        },
    },
};

const getWatchingAccounts = (contractAddress?: TokenAddress) =>
    selectStellarContractTokenWatchingAccounts(
        state,
        selectWalletAssetKey(state, XLM, contractAddress),
        DEVICE_KEY,
    );

describe('selectStellarContractTokenWatchingAccounts', () => {
    it('lists only the accounts whose watch list holds the token', () => {
        expect(getWatchingAccounts(CONTRACT_TOKEN)).toEqual([watchingAccount]);
    });

    it('lists no account for a token nobody added by hand', () => {
        expect(getWatchingAccounts(OTHER_CONTRACT_TOKEN)).toEqual([]);
    });

    it('lists no account for the coin', () => {
        expect(getWatchingAccounts()).toEqual([]);
    });
});
