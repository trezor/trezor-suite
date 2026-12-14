import '@suite-common/test-utils/globalOverrides';

import { type MessageDescriptor, createIntl } from 'react-intl';

import { screen } from '@testing-library/react';

import { initialState as selectedAccountInitialState } from '@suite/account';
import { messages } from '@suite/intl';
import { mockNetworkIcon, mockNetworksState } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { DEFAULT_BLOCKCHAIN, getWalletAssetKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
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

const CARDANO_TOKEN =
    'f43a62fdc3965df486de8a0d32fe800963589c41b38946602a0dc53541474958' as TokenAddress;

const STELLAR_RESERVE = { misc: { reserve: '100' } };

const RESERVE_BANNER = '@wallet/account-banner/reserve';
const IMPORTED_BANNER = '@wallet/account-banner/imported';
const CARDANO_LEGACY_BANNER = '@wallet/account-banner/cardano-legacy';
const BACKEND_BANNER = '@wallet/account-banner/backend-disconnected';

const intl = createIntl({ locale: 'en' });
const accountLabelMessage: MessageDescriptor = messages.LABELING_ACCOUNT;
const stellarHistoryMessage: MessageDescriptor = messages.TR_STELLAR_LIMIT_HISTORY_TITLE;
const solanaHistoryMessage: MessageDescriptor = messages.TR_SOLANA_LIMIT_HISTORY_TITLE;
const evmTitleMessage: MessageDescriptor = messages.TR_EVM_EXPLANATION_TITLE;

type GetAccountLabelParams = Pick<Account, 'symbol' | 'index'>;

const getAccountLabel = ({ symbol, index }: GetAccountLabelParams) =>
    intl.formatMessage(accountLabelMessage, {
        networkName: getNetwork(symbol).name,
        index: index + 1,
    });

type MockAssetAccountParams = Pick<Account, 'symbol'> & Partial<Account>;

const mockAssetAccount = (
    { symbol, index = 0, balance = '1000', ...rest }: MockAssetAccountParams,
    networkSpecific?: Parameters<typeof mockWalletAccount>[1],
) =>
    mockWalletAccount(
        {
            symbol,
            descriptor: asAccountDescriptor(`${symbol}${index}${rest.accountType ?? 'normal'}`),
            deviceState: DEVICE_STATE,
            index,
            balance,
            formattedBalance: balance,
            ...rest,
        },
        networkSpecific,
    );

type RenderBannersParams = {
    symbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    accounts: Account[];
    isBackendConnected?: boolean;
    isWalletConnectionUp?: boolean;
};

const renderBanners = ({
    symbol,
    contractAddress,
    accounts,
    isBackendConnected = true,
    isWalletConnectionUp = true,
}: RenderBannersParams) => {
    const initialState: MockSuiteState = {
        ...mockInitialAppState,
        networks: mockNetworksState([symbol]),
        metadata: {
            ...mockInitialAppState.metadata,
            providers: [],
            selectedProvider: { labels: '', passwords: '' },
        },
        device: {
            ...mockInitialAppState.device,
            selectedDevice: mockSuiteDevice({ state: { staticSessionId: DEVICE_STATE } }),
        },
        wallet: {
            ...mockInitialAppState.wallet,
            selectedAccount: selectedAccountInitialState,
            accounts,
            blockchain: {
                [symbol]: {
                    ...DEFAULT_BLOCKCHAIN,
                    connected: isBackendConnected,
                    identityConnections: { [DEVICE_STATE]: { connected: isWalletConnectionUp } },
                },
            },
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
                contractAddress,
            })}
        />,
    );
};

describe('AssetDetailAccountBanners', () => {
    it('warns about each funded account below the reserve, by its name', () => {
        const belowReserveAccounts = [
            mockAssetAccount({ symbol: XLM, index: 1, balance: '50' }, STELLAR_RESERVE),
            mockAssetAccount({ symbol: XLM, index: 2, balance: '30' }, STELLAR_RESERVE),
        ];
        renderBanners({
            symbol: XLM,
            accounts: [
                mockAssetAccount({ symbol: XLM, index: 0, balance: '0' }, STELLAR_RESERVE),
                ...belowReserveAccounts,
                mockAssetAccount({ symbol: XLM, index: 3, balance: '500' }, STELLAR_RESERVE),
            ],
        });

        const banners = screen.getAllByTestId(RESERVE_BANNER);

        expect(banners).toHaveLength(belowReserveAccounts.length);
        belowReserveAccounts.forEach((account, index) =>
            expect(banners[index]).toHaveTextContent(getAccountLabel(account)),
        );
    });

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

    it('lists the legacy Cardano accounts that still hold ADA', () => {
        const fundedLegacyAccounts = [
            mockAssetAccount({ symbol: ADA, index: 1, accountType: 'legacy' }),
            mockAssetAccount({ symbol: ADA, index: 2, accountType: 'legacy' }),
        ];
        const emptyLegacyAccount = mockAssetAccount({
            symbol: ADA,
            index: 3,
            balance: '0',
            accountType: 'legacy',
        });
        renderBanners({
            symbol: ADA,
            accounts: [
                mockAssetAccount({ symbol: ADA, index: 0 }),
                ...fundedLegacyAccounts,
                emptyLegacyAccount,
            ],
        });

        const banner = screen.getByTestId(CARDANO_LEGACY_BANNER);

        fundedLegacyAccounts.forEach(account =>
            expect(banner).toHaveTextContent(getAccountLabel(account)),
        );
        expect(banner).not.toHaveTextContent(getAccountLabel(emptyLegacyAccount));
    });

    it('does not ask to move ADA on the page of a Cardano token', () => {
        renderBanners({
            symbol: ADA,
            contractAddress: CARDANO_TOKEN,
            accounts: [
                mockAssetAccount({
                    symbol: ADA,
                    accountType: 'legacy',
                    tokens: [mockAccountToken({ contract: CARDANO_TOKEN, balance: '5' })],
                }),
                mockAssetAccount({
                    symbol: ADA,
                    index: 1,
                    imported: true,
                    accountType: 'imported',
                    tokens: [mockAccountToken({ contract: CARDANO_TOKEN, balance: '5' })],
                }),
            ],
        });

        expect(screen.getByTestId(IMPORTED_BANNER)).toBeInTheDocument();
        expect(screen.queryByTestId(CARDANO_LEGACY_BANNER)).not.toBeInTheDocument();
    });

    it('reports a dead backend once for accounts that share it', () => {
        renderBanners({
            symbol: XLM,
            isBackendConnected: false,
            accounts: [
                mockAssetAccount({ symbol: XLM, index: 0, balance: '500' }),
                mockAssetAccount({ symbol: XLM, index: 1, balance: '500' }),
            ],
        });

        expect(screen.getAllByTestId(BACKEND_BANNER)).toHaveLength(1);
    });

    it('reports the wallet connection of an Ethereum network that is down while the shared one is up', () => {
        renderBanners({
            symbol: ETH,
            isWalletConnectionUp: false,
            accounts: [mockAssetAccount({ symbol: ETH, balance: '500' })],
        });

        expect(screen.getByTestId(BACKEND_BANNER)).toBeInTheDocument();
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
});
