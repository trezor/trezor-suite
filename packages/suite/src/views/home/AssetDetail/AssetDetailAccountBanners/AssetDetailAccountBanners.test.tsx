import '@suite-common/test-utils/globalOverrides';

import { type MessageDescriptor, createIntl } from 'react-intl';

import { screen } from '@testing-library/react';

import { initialState as selectedAccountInitialState } from '@suite/account';
import { messages } from '@suite/intl';
import { mockNetworkIcon, mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { getNetwork } from '@suite-common/wallet-config';
import { DEFAULT_BLOCKCHAIN, getWalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type StaticSessionId } from '@trezor/device-utils';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { AssetDetailAccountBanners } from './AssetDetailAccountBanners';
import { type MockSuiteState, mockInitialAppState } from '../../../../../mocks/mockInitialAppState';

const DEVICE_STATE = '1stTestnetAddress@device_id:0' as StaticSessionId;

const XLM = asNetworkSymbol('xlm');
const ADA = asNetworkSymbol('ada');
const SOL = asNetworkSymbol('sol');
const ETH = asNetworkSymbol('eth');
const POL = asNetworkSymbol('pol');

const IMPORTED_BANNER = '@wallet/account-banner/imported';

const intl = createIntl({ locale: 'en' });
const stellarHistoryMessage: MessageDescriptor = messages.TR_STELLAR_LIMIT_HISTORY_TITLE;
const solanaHistoryMessage: MessageDescriptor = messages.TR_SOLANA_LIMIT_HISTORY_TITLE;
const evmTitleMessage: MessageDescriptor = messages.TR_EVM_EXPLANATION_TITLE;
const someFailedMessage: MessageDescriptor =
    messages.TR_ASSET_DETAIL_ACCOUNTS_LOAD_FAILED_PARTIAL_TITLE;
const allFailedMessage: MessageDescriptor = messages.TR_ASSET_DETAIL_ACCOUNTS_LOAD_FAILED_TITLE;

const mockFailedAccount = (symbol: NetworkSymbol, index: number) =>
    mockWalletAccount(
        {
            symbol,
            descriptor: asAccountDescriptor(`failed:${index}:${symbol}:normal`),
            deviceState: DEVICE_STATE,
            index,
            balance: '0',
            formattedBalance: '0',
            visible: true,
        },
        undefined,
        { failed: true, error: 'Backend unreachable' },
    );

type MockAssetAccountParams = Pick<Account, 'symbol'> & Partial<Account>;

const mockAssetAccount = ({
    symbol,
    index = 0,
    balance = '1000',
    ...rest
}: MockAssetAccountParams) =>
    mockWalletAccount({
        symbol,
        descriptor: asAccountDescriptor(`${symbol}${index}${rest.accountType ?? 'normal'}`),
        deviceState: DEVICE_STATE,
        index,
        balance,
        formattedBalance: balance,
        ...rest,
    });

type RenderBannersParams = {
    symbol: NetworkSymbol;
    accounts: Account[];
};

const renderBanners = ({ symbol, accounts }: RenderBannersParams) => {
    const initialState: MockSuiteState = {
        ...mockInitialAppState,
        networks: mockNetworksState([symbol]),
        device: {
            ...mockInitialAppState.device,
            selectedDevice: mockSuiteDevice({ state: { staticSessionId: DEVICE_STATE } }),
        },
        wallet: {
            ...mockInitialAppState.wallet,
            selectedAccount: selectedAccountInitialState,
            accounts,
            blockchain: { [symbol]: { ...DEFAULT_BLOCKCHAIN, connected: true } },
            settings: { ...mockInitialAppState.wallet.settings, enabledNetworks: [symbol] },
        },
    };
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: initialState,
    });

    renderWithProviders(
        { ...services, networks: { networkIcon: mockNetworkIcon() } },
        <AssetDetailAccountBanners
            assetKey={getWalletAssetKey({
                deviceState: DEVICE_STATE,
                networkSymbol: symbol,
                contractAddress: undefined,
            })}
        />,
    );
};

describe('AssetDetailAccountBanners', () => {
    it('says nothing about a watch-only account with none of the asset', () => {
        renderBanners({
            symbol: XLM,
            accounts: [
                mockAssetAccount({ symbol: XLM, index: 0, balance: '500' }),
                mockAssetAccount({
                    symbol: XLM,
                    index: 1,
                    balance: '0',
                    imported: true,
                    accountType: 'imported',
                }),
            ],
        });

        expect(screen.queryByTestId(IMPORTED_BANNER)).not.toBeInTheDocument();
    });

    it('mentions a watch-only account holding the asset', () => {
        renderBanners({
            symbol: XLM,
            accounts: [
                mockAssetAccount({
                    symbol: XLM,
                    balance: '500',
                    imported: true,
                    accountType: 'imported',
                }),
            ],
        });

        expect(screen.getByTestId(IMPORTED_BANNER)).toBeInTheDocument();
    });

    it.each([
        { symbol: XLM, isShown: true },
        { symbol: ADA, isShown: false },
    ])('limits the history to 12 months on $symbol: $isShown', ({ symbol, isShown }) => {
        renderBanners({ symbol, accounts: [mockAssetAccount({ symbol })] });

        expect(screen.queryAllByText(intl.formatMessage(stellarHistoryMessage))).toHaveLength(
            isShown ? 1 : 0,
        );
    });

    it.each([
        { transactionCount: 100, isShown: true },
        { transactionCount: 99, isShown: false },
    ])(
        'limits the Solana history for an account with $transactionCount transactions: $isShown',
        ({ transactionCount, isShown }) => {
            renderBanners({
                symbol: SOL,
                accounts: [
                    mockAssetAccount({
                        symbol: SOL,
                        history: { total: transactionCount, tokens: 0, unconfirmed: 0 },
                    }),
                ],
            });

            expect(screen.queryAllByText(intl.formatMessage(solanaHistoryMessage))).toHaveLength(
                isShown ? 1 : 0,
            );
        },
    );

    it.each([
        { symbol: POL, isShown: true },
        { symbol: ETH, isShown: false },
    ])('explains that $symbol is an EVM network of its own: $isShown', ({ symbol, isShown }) => {
        renderBanners({ symbol, accounts: [mockAssetAccount({ symbol })] });

        expect(
            screen.queryAllByText(
                intl.formatMessage(evmTitleMessage, { network: getNetwork(symbol).name }),
            ),
        ).toHaveLength(isShown ? 1 : 0);
    });

    it('tells that some account data did not load when another account of the asset loaded', () => {
        renderBanners({
            symbol: XLM,
            accounts: [
                mockAssetAccount({ symbol: XLM, index: 0, balance: '500' }),
                mockFailedAccount(XLM, 1),
            ],
        });

        expect(screen.getByText(intl.formatMessage(someFailedMessage))).toBeInTheDocument();
        expect(screen.queryByText(intl.formatMessage(allFailedMessage))).not.toBeInTheDocument();
    });

    it('tells that the account data did not load when no account of the asset loaded', () => {
        renderBanners({
            symbol: XLM,
            accounts: [mockFailedAccount(XLM, 0), mockFailedAccount(XLM, 1)],
        });

        expect(screen.getByText(intl.formatMessage(allFailedMessage))).toBeInTheDocument();
    });

    it('tells once why the accounts of the asset did not load', () => {
        renderBanners({
            symbol: XLM,
            accounts: [mockFailedAccount(XLM, 0), mockFailedAccount(XLM, 1)],
        });

        expect(screen.getByText('Stellar: Backend unreachable')).toBeInTheDocument();
    });

    it('says nothing about loading when every account of the asset loaded', () => {
        renderBanners({
            symbol: XLM,
            accounts: [mockAssetAccount({ symbol: XLM, index: 0, balance: '500' })],
        });

        expect(screen.queryByTestId('@asset-detail/failed-accounts')).not.toBeInTheDocument();
    });
});
