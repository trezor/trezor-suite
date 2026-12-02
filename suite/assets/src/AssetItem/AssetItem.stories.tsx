import { type ReactNode, useMemo } from 'react';
import { Provider } from 'react-redux';

import { configureStore } from '@reduxjs/toolkit';
import { type Meta, type StoryObj } from '@storybook/react';
import { action } from 'storybook/actions';

import { IntlProviderForTests } from '@suite/intl';
import { type DiscreetModeRootState } from '@suite-common/discreet-mode';
import { MockedFormatterProvider } from '@suite-common/formatters/mocks';
import { type NetworksRootState } from '@suite-common/networks';
import { mockNetworkMetadata, mockNetworksState } from '@suite-common/networks/mocks';
import { TokenMetadataProvider, type TokenMetadataSource } from '@suite-common/token';
import { type TokenDefinitionsRootState } from '@suite-common/token-definitions';
import { toTokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol, asNetworkSymbol } from '@suite-common/wallet-config';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { getFramePropsStory } from '@trezor/components';
import { ServicesProvider } from '@trezor/dependency-injection';
import { mockProductComponentsServices } from '@trezor/product-components/mocks';
import { BigNumber, typedObjectKeys } from '@trezor/utils';

import { AssetItem, type AssetItemProps } from './AssetItem';

type StoryState = AccountsRootState &
    DiscreetModeRootState &
    TokenDefinitionsRootState &
    NetworksRootState;

type StoryArgs = Pick<AssetItemProps, 'borderRadius' | 'padding'> & {
    networkSymbol: NetworkSymbol;
    contractAddress?: string;
    cryptoAmount?: string;
    fiatAmount?: string;
    isDisabled?: boolean;
    isDiscreet?: boolean;
};

const networkSymbols = typedObjectKeys(mockNetworkMetadata).map(symbol => asNetworkSymbol(symbol));
const networks = mockNetworksState(networkSymbols);

const usdcContract = toTokenAddress('0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48');
const unrecognizedContract = toTokenAddress('0x0000000000000000000000000000000000000002');
const missingMetadataContract = toTokenAddress('0x0000000000000000000000000000000000000003');

const tokenMetadataSources: TokenMetadataSource[] = [
    {
        networkSymbol: asNetworkSymbol('eth'),
        tokens: [
            {
                contract: usdcContract,
                name: 'USD Coin',
                symbol: 'USDC',
                decimals: 6,
                isRecognized: true,
            },
            {
                contract: unrecognizedContract,
                name: 'https://scam.com/claim',
                symbol: 'https://scam.com/claim',
                decimals: 18,
            },
        ],
    },
];

const contractAddressLabels = {
    '': 'Native asset',
    [usdcContract]: 'USDC',
    [unrecognizedContract]: 'Unrecognized token',
    [missingMetadataContract]: 'Missing metadata',
};

type StoryProvidersProps = {
    isDiscreet: boolean;
    children: ReactNode;
};

const StoryProviders = ({ isDiscreet, children }: StoryProvidersProps) => {
    const services = useMemo(() => {
        const state: StoryState = {
            wallet: { accounts: [] },
            discreetMode: { isActive: isDiscreet },
            tokenDefinitions: {},
            networks,
        };

        return {
            ...mockProductComponentsServices(),
            store: configureStore({ reducer: () => state }),
        };
    }, [isDiscreet]);

    return (
        <Provider store={services.store}>
            <ServicesProvider services={services}>
                <IntlProviderForTests>
                    <MockedFormatterProvider>
                        <TokenMetadataProvider sources={tokenMetadataSources}>
                            {children}
                        </TokenMetadataProvider>
                    </MockedFormatterProvider>
                </IntlProviderForTests>
            </ServicesProvider>
        </Provider>
    );
};

const meta: Meta<StoryArgs> = {
    title: 'AssetItem',
    decorators: [
        (Story, { args }) => (
            <StoryProviders isDiscreet={args.isDiscreet === true}>
                <Story />
            </StoryProviders>
        ),
    ],
    args: {
        borderRadius: 10,
        padding: { top: 12, right: 12, bottom: 12, left: 8 },
        networkSymbol: asNetworkSymbol('eth'),
        contractAddress: usdcContract,
        cryptoAmount: '1250.123456',
        fiatAmount: '1250.12',
        isDisabled: false,
        isDiscreet: false,
    },
    argTypes: {
        ...getFramePropsStory(['borderRadius', 'padding']).argTypes,
        networkSymbol: {
            control: 'select',
            options: networkSymbols,
        },
        contractAddress: {
            control: { type: 'select', labels: contractAddressLabels },
            options: typedObjectKeys(contractAddressLabels),
            if: { arg: 'networkSymbol', eq: 'eth' },
        },
        cryptoAmount: { control: 'text' },
        fiatAmount: { control: 'text' },
    },
    render: ({
        borderRadius,
        padding,
        networkSymbol,
        contractAddress,
        cryptoAmount,
        fiatAmount,
        isDisabled,
    }) => (
        <AssetItem
            borderRadius={borderRadius}
            padding={padding}
            networkSymbol={networkSymbol}
            contractAddress={
                networkSymbol === 'eth' && contractAddress
                    ? toTokenAddress(contractAddress)
                    : undefined
            }
            balance={
                cryptoAmount === undefined
                    ? undefined
                    : {
                          cryptoAmount,
                          fiatAmount:
                              fiatAmount === undefined
                                  ? null
                                  : asBaseCurrencyAmount(new BigNumber(fiatAmount)),
                      }
            }
            isDisabled={isDisabled}
            onClick={action('onClick')}
        />
    ),
};

export default meta;
type Story = StoryObj<StoryArgs>;

export const Default: Story = {};
