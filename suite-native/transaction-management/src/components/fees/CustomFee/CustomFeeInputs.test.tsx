import { type Store } from '@reduxjs/toolkit';

import { type FeesRootState } from '@suite-common/wallet-core';
import type { AccountKey } from '@suite-common/wallet-types';
import { Form } from '@suite-native/forms';
import { getTranslation } from '@suite-native/intl';
import {
    act,
    createStoreFromPreloadedState,
    renderHookWithStoreProvider,
    renderWithStoreProvider,
    userEvent,
} from '@suite-native/test-utils-store';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { CustomFeeInputs, type CustomFeeInputsProps } from './CustomFeeInputs';
import { type FeesFormType } from '../../..';
import { ETH_ACCOUNT_KEY, getWalletState } from '../../../__fixtures__/walletState';
import { type UseFeesFormProps, useFeesForm } from '../../../hooks';

type State = FeesRootState;

// Mock the selectors
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    selectConvertedNetworkFeeInfo: jest.fn(),
}));

const mockSelectConvertedNetworkFeeInfo = jest.requireMock(
    '@suite-common/wallet-core',
).selectConvertedNetworkFeeInfo;

const btcSymbol = asNetworkSymbol('btc');
const ethSymbol = asNetworkSymbol('eth');

describe('CustomFeeInputs', () => {
    let store: Store<State>;

    const defaultProps = {
        symbol: btcSymbol,
    };
    const defaultState: State = {
        wallet: getWalletState(),
    };

    const renderUseFeesForm = async (accountKey: AccountKey = ETH_ACCOUNT_KEY) => {
        const { result } = await renderHookWithStoreProvider(
            () =>
                useFeesForm({
                    accountKey,
                    defaultFeePerUnit: '1',
                }),
            { services: { store }, preloadedState: defaultState },
        );

        return result.current;
    };

    const renderCustomFeeInputs = ({
        form,
        props,
    }: {
        form: FeesFormType;
        props?: Partial<CustomFeeInputsProps>;
    }) => {
        const finalProps = { ...defaultProps, ...props };

        return renderWithStoreProvider(<CustomFeeInputs {...finalProps} />, {
            preloadedState: defaultState,
            services: { store },
            wrapper: ({ children }) => <Form form={form}>{children}</Form>,
        });
    };

    beforeEach(() => {
        store = createStoreFromPreloadedState(defaultState);
        // Default mock implementations
        mockSelectConvertedNetworkFeeInfo.mockReturnValue({
            minFee: '1',
            maxFee: '100',
        });
    });
    afterEach(() => {
        jest.clearAllMocks();
    });
    describe('Rendering', () => {
        it('should render fee per unit input for bitcoin', async () => {
            const form = await renderUseFeesForm();
            const { getByText, getByTestId } = await renderCustomFeeInputs({
                form,
            });
            expect(
                getByText(
                    getTranslation('transactionManagement.fees.custom.bottomSheet.label.feeRate'),
                ),
            ).toBeTruthy();
            expect(getByTestId('@transactionManagement/customFeePerUnit-input')).toBeTruthy();
        });

        it('should render fee per unit input for ethereum', async () => {
            const form = await renderUseFeesForm();
            const { getByText, getByTestId } = await renderCustomFeeInputs({
                form,
                props: { symbol: ethSymbol },
            });

            expect(
                getByText(
                    getTranslation('transactionManagement.fees.custom.bottomSheet.label.gasPrice'),
                ),
            ).toBeTruthy();
            expect(getByTestId('@transactionManagement/customFeePerUnit-input')).toBeTruthy();
        });

        it('should render fee limit input for ethereum', async () => {
            const form = await renderUseFeesForm();
            const { getByText, getByTestId } = await renderCustomFeeInputs({
                form,
                props: { symbol: ethSymbol },
            });

            expect(
                getByText(
                    getTranslation('transactionManagement.fees.custom.bottomSheet.label.gasLimit'),
                ),
            ).toBeTruthy();
            expect(getByTestId('@transactionManagement/customFeeLimit-input')).toBeTruthy();
        });

        it('should not render fee limit input for bitcoin', async () => {
            const form = await renderUseFeesForm();
            const { queryByText, queryByTestId } = await renderCustomFeeInputs({
                form,
                props: { symbol: btcSymbol },
            });
            expect(
                queryByText(
                    getTranslation('transactionManagement.fees.custom.bottomSheet.label.gasLimit'),
                ),
            ).toBeNull();
            expect(queryByTestId('@transactionManagement/customFeeLimit-input')).toBeNull();
        });

        it('should display correct units for different networks', async () => {
            const form = await renderUseFeesForm();
            const { getByText } = await renderCustomFeeInputs({
                form,
                props: { symbol: btcSymbol },
            });
            expect(getByText('sat/vB')).toBeTruthy();

            const { getByText: getByText2 } = await renderCustomFeeInputs({
                form,
                props: { symbol: ethSymbol },
            });
            expect(getByText2('Gwei')).toBeTruthy();
        });

        it('should show minimum fee hint for bitcoin', async () => {
            const form = await renderUseFeesForm();
            const { getByText } = await renderCustomFeeInputs({
                form,
                props: { symbol: btcSymbol },
            });
            expect(
                getByText(
                    getTranslation('transactionManagement.fees.custom.bottomSheet.minimumLabel', {
                        feePerUnit: '1 sat/vB',
                    }),
                ),
            ).toBeTruthy();
        });

        it('should not show minimum fee hint for ethereum', async () => {
            const form = await renderUseFeesForm();
            const { queryByText } = await renderCustomFeeInputs({
                form,
                props: { symbol: ethSymbol },
            });
            expect(
                queryByText(
                    getTranslation('transactionManagement.fees.custom.bottomSheet.minimumLabel', {
                        feePerUnit: '1 Gwei',
                    }),
                ),
            ).toBeNull();
        });
    });

    describe('Clearing', () => {
        it('should keep a cleared fee rate empty when its default is refreshed', async () => {
            const { result, rerender } = await renderHookWithStoreProvider(useFeesForm, {
                initialProps: { accountKey: ETH_ACCOUNT_KEY, defaultFeePerUnit: '1' },
                services: { store },
                preloadedState: defaultState,
            });
            const { getByTestId } = await renderCustomFeeInputs({ form: result.current });
            const input = getByTestId('@transactionManagement/customFeePerUnit-input');
            expect(input).toHaveDisplayValue('1');

            await userEvent.clear(input);
            await act(() => rerender({ accountKey: ETH_ACCOUNT_KEY, defaultFeePerUnit: '2' }));

            expect(input).toHaveDisplayValue('');
        });

        it('should fill an untouched fee rate with a late default after another field is edited', async () => {
            const { result, rerender } = await renderHookWithStoreProvider(useFeesForm, {
                initialProps: { accountKey: ETH_ACCOUNT_KEY } as UseFeesFormProps,
                services: { store },
                preloadedState: defaultState,
            });
            const form = result.current;
            // The fees sheet reads isDirty, which makes the form derive dirtiness for every field.
            form.subscribe({ formState: { isDirty: true }, callback: () => {} });
            const { getByTestId } = await renderCustomFeeInputs({
                form,
                props: { symbol: ethSymbol },
            });
            const feeRateInput = getByTestId('@transactionManagement/customFeePerUnit-input');
            expect(feeRateInput).toHaveDisplayValue('');

            await userEvent.type(getByTestId('@transactionManagement/customFeeLimit-input'), '1');
            await act(() => rerender({ accountKey: ETH_ACCOUNT_KEY, defaultFeePerUnit: '2' }));

            expect(feeRateInput).toHaveDisplayValue('2');
        });
    });
});
