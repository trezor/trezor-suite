import { type HiddenAccountsRootState } from '@suite/account';
import { suiteSettingsInitialState } from '@suite/settings';
import { type AssetAccountsRootState } from '@suite-common/assets';
import { mockStakingState } from '@suite-common/earn-staking/mocks';
import { type StakingPosition } from '@suite-common/earn-staking-common';
import { mockStakingPosition } from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { initialSuiteSyncDataState, initialSuiteSyncState } from '@suite-common/suite-sync';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { toTokenAddress } from '@suite-common/tokens';
import { type WalletAssetKey, getWalletAssetKey } from '@suite-common/wallet-core';
import { type Account, type AccountKey, asAccountDescriptor } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { selectAssetSendTargets } from './selectAssetSendTargets';

const ethSymbol = asNetworkSymbol('eth');
const btcSymbol = asNetworkSymbol('btc');
const deviceState = '1stTestnetAddress@device_id:0';
const usdcAddress = toTokenAddress(`0x${'a'.repeat(40)}`);

const ethKey: WalletAssetKey = getWalletAssetKey({ deviceState, networkSymbol: ethSymbol });
const usdcKey: WalletAssetKey = getWalletAssetKey({
    deviceState,
    networkSymbol: ethSymbol,
    contractAddress: usdcAddress,
});

type State = AssetAccountsRootState & HiddenAccountsRootState;

const buildState = (
    accounts: Account[],
    stakingPositions: Partial<Record<AccountKey, readonly StakingPosition[]>> = {},
): State => ({
    suiteSettings: suiteSettingsInitialState,
    suiteSync: initialSuiteSyncState,
    suiteSyncData: initialSuiteSyncDataState,
    messageSystem: messageSystemInitialState,
    earn: { staking: mockStakingState({ positions: stakingPositions }) },
    wallet: { accounts },
    device: {
        devices: [],
        buttonRequestsByPath: {},
        selectedDevice: mockSuiteDevice({ state: { staticSessionId: deviceState } }),
    },
    tokenDefinitions: {},
});

const ethAccount = (index: number, account: Partial<Account> = {}) =>
    mockWalletAccount({
        symbol: ethSymbol,
        index,
        descriptor: asAccountDescriptor(`eth${index}`),
        balance: '1',
        formattedBalance: '1',
        ...account,
    });

describe('selectAssetSendTargets', () => {
    it('targets the visible accounts with a spendable balance of the coin', () => {
        const funded = ethAccount(0);
        const empty = ethAccount(1, { balance: '0', formattedBalance: '0' });
        const hidden = ethAccount(2, { visible: false });
        const otherNetwork = mockWalletAccount({ symbol: btcSymbol, balance: '1' });

        expect(
            selectAssetSendTargets(buildState([funded, empty, hidden, otherNetwork]), ethKey),
        ).toEqual([{ account: funded, contractAddress: undefined }]);
    });

    it('targets the accounts holding the token with its contract', () => {
        const holding = ethAccount(0, {
            tokens: [mockAccountToken({ contract: usdcAddress, balance: '5' })],
        });
        const zeroBalance = ethAccount(1, {
            tokens: [mockAccountToken({ contract: usdcAddress, balance: '0' })],
        });
        const notHolding = ethAccount(2);

        expect(
            selectAssetSendTargets(buildState([holding, zeroBalance, notHolding]), usdcKey),
        ).toEqual([{ account: holding, contractAddress: usdcAddress }]);
    });

    it('leaves out an account whose only funds are staked', () => {
        const stakedOnly = ethAccount(0, { balance: '0', formattedBalance: '0' });
        const funded = ethAccount(1);

        expect(
            selectAssetSendTargets(
                buildState([stakedOnly, funded], { [stakedOnly.key]: [mockStakingPosition()] }),
                ethKey,
            ),
        ).toEqual([{ account: funded, contractAddress: undefined }]);
    });

    it('returns nothing without a selected device', () => {
        const state: State = {
            ...buildState([ethAccount(0)]),
            device: { devices: [], buttonRequestsByPath: {} },
        };

        expect(selectAssetSendTargets(state, ethKey)).toEqual([]);
    });
});
