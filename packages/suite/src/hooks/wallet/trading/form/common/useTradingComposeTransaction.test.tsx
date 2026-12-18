import { useForm } from 'react-hook-form';

import { act, waitFor } from '@testing-library/react';
import { type BtcSwapComposeTemplate } from 'invity-api';

import { QueryClientProvider } from '@suite-common/react-query';
import { createTestCompositionRoot, renderHookWithStoreProvider } from '@suite-common/test-utils';
import {
    TRADING_EXCHANGE_FROM_ADDRESS,
    TRADING_FORM_OUTPUT_AMOUNT,
    type TradingExchangeFormProps,
    type TradingSellFormProps,
    type TradingTradeSellExchangeType,
    deriveBitcoinSwapFromAddresses,
} from '@suite-common/trading';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '@suite-common/trading/mocks';
import { getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { PROTO } from '@trezor/connect';
import {
    type PrecomposedLevels,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getComposeAddressPlaceholder } from '#src/utils/wallet/trading/tradingUtils';

import { useTradingComposeTransaction } from './useTradingComposeTransaction';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';

const STALE_ADDRESS = 'stale-btc-placeholder';
const BTC_PLACEHOLDER = 'btc-placeholder-address';
const SOL_PLACEHOLDER = 'sol-placeholder-address';
const EXTERNAL_ADDRESS = 'external-address-set-meanwhile';

const mockTranslationString = (id: string) => id;

jest.mock('@suite/intl', () => ({
    ...jest.requireActual('@suite/intl'),
    useTranslation: () => ({ translationString: mockTranslationString }),
}));

let mockComposedLevels: PrecomposedLevels | undefined;
let mockSelectedFee = 'normal';

jest.mock('#src/hooks/wallet/form/useCompose', () => ({
    useCompose: () => ({
        isLoading: false,
        composeRequest: jest.fn(),
        composedLevels: mockComposedLevels,
        onFeeLevelChange: jest.fn(),
        setComposedLevels: jest.fn(),
    }),
}));

jest.mock('@suite/fees', () => ({
    ...jest.requireActual('@suite/fees'),
    useFees: () => ({ changeFeeLevel: jest.fn(), selectedFee: mockSelectedFee }),
}));

jest.mock('#src/utils/wallet/trading/tradingUtils', () => ({
    ...jest.requireActual('#src/utils/wallet/trading/tradingUtils'),
    getComposeAddressPlaceholder: jest.fn(),
}));

jest.mock('@suite-common/trading', () => ({
    ...jest.requireActual('@suite-common/trading'),
    deriveBitcoinSwapFromAddresses: jest.fn(),
}));

const mockGetComposeAddressPlaceholder = getComposeAddressPlaceholder as jest.Mock;
const mockDeriveBitcoinSwapFromAddresses = deriveBitcoinSwapFromAddresses as jest.Mock;

const BTC_ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('btc'), formattedBalance: '2' });
const BTC_ACCOUNT_B = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('otherBtcAccount'),
    formattedBalance: '2',
});
const SOL_ACCOUNT = mockWalletAccount({ symbol: asNetworkSymbol('sol'), formattedBalance: '0.4' });

const feeData = (blockTime: number) => ({
    blockHeight: 0,
    blockTime,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: -1,
    dustLimit: -1,
    levels: [{ label: 'normal' as const, feePerUnit: '2', blocks: 2 }],
});

const buildDefaults = (): TradingSellFormProps =>
    ({
        outputs: [
            {
                type: 'payment',
                address: STALE_ADDRESS,
                amount: '',
                fiat: '',
                currency: { value: 'usd', label: 'USD' },
                token: null,
                label: '',
            },
        ],
        amountInCrypto: true,
        options: ['broadcast'],
        feePerUnit: '',
        feeLimit: '',
        transactionData: '',
        destinationTag: '',
    }) as unknown as TradingSellFormProps;

type RenderComposeTransactionParams = {
    type?: TradingTradeSellExchangeType;
    btcSwapComposeTemplate?: BtcSwapComposeTemplate;
    defaultValues?: Partial<TradingSellFormProps>;
    bitcoinAmountUnit?: PROTO.AmountUnit;
};

const BTC_SWAP_COMPOSE_TEMPLATE: BtcSwapComposeTemplate = {
    extraOutputs: [{ type: 'opreturn', dataHex: 'aa' }],
};

const renderComposeTransaction = ({
    type = 'sell',
    btcSwapComposeTemplate,
    defaultValues,
    bitcoinAmountUnit,
}: RenderComposeTransactionParams = {}) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            wallet: {
                accounts: [BTC_ACCOUNT, BTC_ACCOUNT_B, SOL_ACCOUNT],
                fees: {
                    btc: { status: 'preloaded', data: feeData(600) },
                    sol: { status: 'preloaded', data: feeData(-1) },
                },
                settings: { addressDisplayType: 'original', bitcoinAmountUnit },
            },
            device: { devices: [], selectedDevice: undefined },
        } as any,
    });
    const queryClient = mockTradingQueryClient({
        infoCatalog: mockTradingInfoCatalog({ config: { btcSwapComposeTemplate } }),
    });

    type TradingComposeTransactionHookParams = { account: Account };

    return renderHookWithStoreProvider(
        ({ account }: TradingComposeTransactionHookParams) => {
            const methods = useForm<TradingSellFormProps | TradingExchangeFormProps>({
                mode: 'onChange',
                defaultValues: { ...buildDefaults(), ...defaultValues },
            });
            const compose = useTradingComposeTransaction({
                type,
                account,
                network: getNetwork(account.symbol),
                methods,
                setShowReserveBanner: jest.fn(),
            });

            return { methods, compose };
        },
        {
            services,
            initialProps: { account: BTC_ACCOUNT },
            wrapper: ({ children }) => (
                <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
            ),
        },
    );
};

const FEE_ERROR_LEVELS: PrecomposedLevels = {
    normal: {
        type: 'error',
        error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT',
        errorMessage: {
            id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE_WITH_ETH_AMOUNT',
            values: { networkDisplaySymbol: 'ETH', feeAmount: '0.000076965689338' },
        },
    },
};

const getComposedLevel = (max: string): PrecomposedLevels[string] => ({
    type: 'nonfinal',
    max,
    totalSpent: '100000',
    fee: '1025',
    feePerByte: '9.15',
    bytes: 112,
    inputs: [],
});

const MAX_LEVELS: PrecomposedLevels = {
    high: getComposedLevel('0.7'),
    normal: getComposedLevel('0.8'),
    low: getComposedLevel('0.9'),
};

describe('useTradingComposeTransaction', () => {
    beforeEach(() => {
        mockGetComposeAddressPlaceholder.mockImplementation((account: Account) =>
            Promise.resolve(account.symbol === 'sol' ? SOL_PLACEHOLDER : BTC_PLACEHOLDER),
        );
    });

    afterEach(() => {
        jest.clearAllMocks();
        mockComposedLevels = undefined;
        mockSelectedFee = 'normal';
    });

    it('shows the short fee error without the fee amount', async () => {
        mockComposedLevels = FEE_ERROR_LEVELS;

        const { result } = renderComposeTransaction();

        await waitFor(() =>
            expect(
                result.current.methods.getFieldState(TRADING_FORM_OUTPUT_AMOUNT).error?.message,
            ).toBe('AMOUNT_NOT_ENOUGH_CURRENCY_FEE'),
        );
    });

    it('computes swap max at the high fee level', async () => {
        mockComposedLevels = MAX_LEVELS;

        const { result } = renderComposeTransaction({
            type: 'exchange',
            defaultValues: { setMaxOutputId: 0 },
        });

        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_FORM_OUTPUT_AMOUNT)).toBe('0.7'),
        );
    });

    it('computes swap max at the highest fee level that composes', async () => {
        mockComposedLevels = {
            ...MAX_LEVELS,
            high: {
                type: 'error',
                error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                errorMessage: { id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
            },
        };

        const { result } = renderComposeTransaction({
            type: 'exchange',
            defaultValues: { setMaxOutputId: 0 },
        });

        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_FORM_OUTPUT_AMOUNT)).toBe('0.8'),
        );
    });

    it('computes swap max at the custom fee level when no predefined level composes', async () => {
        const feeError: PrecomposedLevels[string] = {
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
            errorMessage: { id: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE' },
        };
        mockComposedLevels = {
            high: feeError,
            normal: feeError,
            low: feeError,
            custom: getComposedLevel('0.6'),
        };
        mockSelectedFee = 'custom';

        const { result } = renderComposeTransaction({
            type: 'exchange',
            defaultValues: { setMaxOutputId: 0 },
        });

        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_FORM_OUTPUT_AMOUNT)).toBe('0.6'),
        );
    });

    it('computes sell max at the selected fee level', async () => {
        mockComposedLevels = MAX_LEVELS;

        const { result } = renderComposeTransaction({ defaultValues: { setMaxOutputId: 0 } });

        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_FORM_OUTPUT_AMOUNT)).toBe('0.8'),
        );
    });

    it('refreshes the compose address placeholder when the send account changes', async () => {
        const { result, rerender } = renderComposeTransaction();

        expect(result.current.methods.getValues('outputs.0.address')).toBe(STALE_ADDRESS);

        rerender({ account: SOL_ACCOUNT });

        await waitFor(() =>
            expect(result.current.methods.getValues('outputs.0.address')).toBe(SOL_PLACEHOLDER),
        );
    });

    it('keeps an address set while the placeholder request was in flight', async () => {
        let resolvePlaceholder: (address: string) => void = () => {};
        const pendingPlaceholder = new Promise<string>(resolve => {
            resolvePlaceholder = resolve;
        });
        mockGetComposeAddressPlaceholder.mockReturnValueOnce(pendingPlaceholder);

        const { result, rerender } = renderComposeTransaction();

        rerender({ account: SOL_ACCOUNT });

        act(() => {
            result.current.methods.setValue('outputs.0.address', EXTERNAL_ADDRESS);
        });

        await act(async () => {
            resolvePlaceholder(SOL_PLACEHOLDER);
            await pendingPlaceholder;
        });

        expect(result.current.methods.getValues('outputs.0.address')).toBe(EXTERNAL_ADDRESS);
    });

    it('does not derive bitcoin swap fromAddress before the compose template is loaded', async () => {
        mockDeriveBitcoinSwapFromAddresses.mockResolvedValue({
            addresses: ['from-addr'],
            amount: '1000',
        });

        renderComposeTransaction({
            type: 'exchange',
            defaultValues: { setMaxOutputId: 0 },
        });

        await act(() => Promise.resolve());

        expect(mockDeriveBitcoinSwapFromAddresses).not.toHaveBeenCalled();
    });

    it('derives bitcoin swap fromAddress once the compose template is available', async () => {
        mockDeriveBitcoinSwapFromAddresses.mockResolvedValue({
            addresses: ['from-addr'],
            amount: '1000',
        });

        const { result } = renderComposeTransaction({
            type: 'exchange',
            btcSwapComposeTemplate: BTC_SWAP_COMPOSE_TEMPLATE,
            defaultValues: { setMaxOutputId: 0 },
        });

        await waitFor(() => expect(mockDeriveBitcoinSwapFromAddresses).toHaveBeenCalledTimes(1));
        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_EXCHANGE_FROM_ADDRESS)).toBe(
                'from-addr',
            ),
        );
        expect(mockDeriveBitcoinSwapFromAddresses).toHaveBeenCalledWith(
            expect.objectContaining({
                btcSwapComposeTemplate: BTC_SWAP_COMPOSE_TEMPLATE,
            }),
        );
    });

    it('derives bitcoin swap fromAddress when the amount is in satoshis', async () => {
        mockDeriveBitcoinSwapFromAddresses.mockResolvedValue({
            addresses: ['from-addr'],
            amount: '100000',
        });

        const { result } = renderComposeTransaction({
            type: 'exchange',
            btcSwapComposeTemplate: BTC_SWAP_COMPOSE_TEMPLATE,
            bitcoinAmountUnit: PROTO.AmountUnit.SATOSHI,
            defaultValues: {
                outputs: [
                    {
                        type: 'payment',
                        address: STALE_ADDRESS,
                        amount: '100000',
                        fiat: '',
                        currency: { value: 'usd', label: 'USD' },
                        token: null,
                        label: '',
                    },
                ],
            },
        });

        await waitFor(() => expect(mockDeriveBitcoinSwapFromAddresses).toHaveBeenCalledTimes(1));
        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_EXCHANGE_FROM_ADDRESS)).toBe(
                'from-addr',
            ),
        );
        expect(mockDeriveBitcoinSwapFromAddresses).toHaveBeenCalledWith(
            expect.objectContaining({
                sendStringAmount: '100000',
                shouldSendInSats: true,
            }),
        );
    });

    it('re-derives bitcoin swap fromAddress when the bitcoin account changes', async () => {
        mockDeriveBitcoinSwapFromAddresses
            .mockResolvedValueOnce({ addresses: ['from-addr-1'], amount: '1000' })
            .mockResolvedValueOnce({ addresses: ['from-addr-2'], amount: '1000' });

        const { result, rerender } = renderComposeTransaction({
            type: 'exchange',
            btcSwapComposeTemplate: BTC_SWAP_COMPOSE_TEMPLATE,
            defaultValues: { setMaxOutputId: 0 },
        });

        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_EXCHANGE_FROM_ADDRESS)).toBe(
                'from-addr-1',
            ),
        );

        rerender({ account: BTC_ACCOUNT_B });

        await waitFor(() => expect(mockDeriveBitcoinSwapFromAddresses).toHaveBeenCalledTimes(2));
        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_EXCHANGE_FROM_ADDRESS)).toBe(
                'from-addr-2',
            ),
        );
        expect(mockDeriveBitcoinSwapFromAddresses).toHaveBeenLastCalledWith(
            expect.objectContaining({ account: BTC_ACCOUNT_B }),
        );
    });

    it('clears bitcoin swap fromAddress when derivation fails', async () => {
        mockDeriveBitcoinSwapFromAddresses
            .mockResolvedValueOnce({ addresses: ['from-addr'], amount: '1000' })
            .mockResolvedValueOnce(undefined);

        const { result } = renderComposeTransaction({
            type: 'exchange',
            btcSwapComposeTemplate: BTC_SWAP_COMPOSE_TEMPLATE,
            defaultValues: { setMaxOutputId: 0 },
        });

        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_EXCHANGE_FROM_ADDRESS)).toBe(
                'from-addr',
            ),
        );

        act(() => {
            result.current.methods.setValue(TRADING_FORM_OUTPUT_AMOUNT, '0.2');
        });

        await waitFor(() => expect(mockDeriveBitcoinSwapFromAddresses).toHaveBeenCalledTimes(2));
        await waitFor(() =>
            expect(result.current.methods.getValues(TRADING_EXCHANGE_FROM_ADDRESS)).toBeUndefined(),
        );
    });
});
