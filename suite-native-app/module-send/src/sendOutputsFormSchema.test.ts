import { mockGetNamedAddressSupport } from '@suite-common/address/mocks';
import { type AddressValidator, type SymbolNamedAddressResolver } from '@suite-common/networks';
import { type FeeInfo } from '@suite-common/wallet-types';
import { useForm } from '@suite-native/forms';
import { act, renderHookWithBasicProvider } from '@suite-native/test-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type RecipientComposeError,
    type SendFormFormContext,
    type SendOutputsFormValues,
    sendOutputsFormValidationSchema,
} from './sendOutputsFormSchema';

const EVM_ADDRESS_REGEX = /^0[xX][a-fA-F0-9]{40}$/;
const btcSymbol = asNetworkSymbol('btc');

const networkFeeInfo: FeeInfo = {
    blockHeight: 0,
    blockTime: 0,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 0,
    levels: [],
};

const formValues = {
    outputs: [
        {
            address: '',
            amount: '',
            fiat: '',
            token: null,
        },
    ],
} satisfies SendOutputsFormValues;

const addressValidator = {
    isAddressValid: (_symbol: string, address: string) => EVM_ADDRESS_REGEX.test(address),
    getAddressType: () => 'p2pkh',
    autocorrectAddress: (_symbol: string, address: string) =>
        address.startsWith('0X')
            ? { address: `0x${address.slice(2)}`, type: 'hexPrefix' }
            : { address, type: 'unchanged' },
} as unknown as AddressValidator;

const namedAddressResolver = {
    supportsNamedAddress: (symbol: string) => symbol === 'eth',
    isNameLike: (value: string) => value.includes('.'),
} as unknown as SymbolNamedAddressResolver;

const getNamedAddressSupport = mockGetNamedAddressSupport(namedAddressResolver);

const resolvedAddress = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';

const validateAddress = ({
    address,
    resolvedAddress: outputResolvedAddress,
    symbol = asNetworkSymbol('eth'),
}: {
    address: string;
    resolvedAddress?: string;
    symbol?: SendFormFormContext['symbol'];
}) =>
    sendOutputsFormValidationSchema.validateAt(
        'outputs[0].address',
        { outputs: [{ address, resolvedAddress: outputResolvedAddress }] },
        {
            context: {
                addressValidator,
                symbol,
                namedAddress: getNamedAddressSupport(symbol),
            } satisfies SendFormFormContext,
        },
    );

const createAmountValidationContext = (
    overrides: Partial<SendFormFormContext> = {},
): SendFormFormContext => ({
    symbol: btcSymbol,
    availableBalance: '2000000',
    networkFeeInfo,
    isValueInSats: false,
    isTokenFlow: false,
    decimals: 8,
    ...overrides,
});

const maxSendAmountByFeeLevel = {
    custom: undefined,
    economy: '0.019',
    high: '0.017',
    low: undefined,
    normal: '0.018',
};

const validateEnteredAmount = (enteredAmount: string, context: SendFormFormContext) =>
    sendOutputsFormValidationSchema.validateAt(
        'outputs[0].amount',
        {
            ...formValues,
            outputs: [{ ...formValues.outputs[0], amount: enteredAmount }],
        },
        { context },
    );

describe('sendOutputsFormValidationSchema address', () => {
    it('accepts a hex address', async () => {
        await expect(validateAddress({ address: resolvedAddress })).resolves.toBeDefined();
    });

    it('rejects a valid address that the network would autocorrect', async () => {
        await expect(
            validateAddress({ address: `0X${resolvedAddress.slice(2)}` }),
        ).rejects.toMatchObject({ message: 'The address format is incorrect.' });
    });

    it('rejects a malformed hex address', async () => {
        await expect(validateAddress({ address: '0xnotanaddress' })).rejects.toMatchObject({
            message: 'The address format is incorrect.',
        });
    });

    it('accepts a name whose resolution has not settled yet', async () => {
        await expect(validateAddress({ address: 'vitalik.eth' })).resolves.toBeDefined();
    });

    it('accepts a name that resolved to an address', async () => {
        await expect(
            validateAddress({ address: 'vitalik.eth', resolvedAddress }),
        ).resolves.toBeDefined();
    });

    it('rejects a name that failed to resolve', async () => {
        await expect(
            validateAddress({ address: 'vitalik.eth', resolvedAddress: '' }),
        ).rejects.toMatchObject({
            message: 'Could not resolve name. Check that the name is correct.',
        });
    });

    it('rejects a name on a network without named address support', async () => {
        await expect(
            validateAddress({
                address: 'vitalik.eth',
                resolvedAddress,
                symbol: asNetworkSymbol('btc'),
            }),
        ).rejects.toMatchObject({
            message: 'The address format is incorrect.',
        });
    });
});

describe('sendOutputsFormValidationSchema amount', () => {
    it('accepts an amount within the raw balance when fee-adjusted balance is unavailable', async () => {
        await expect(
            validateEnteredAmount(
                '0.00001',
                createAmountValidationContext({
                    networkFeeInfo: undefined,
                    maxSendAmountByFeeLevel: undefined,
                }),
            ),
        ).resolves.toBe('0.00001');
    });

    it('accepts an amount within the raw balance in sats mode', async () => {
        await expect(
            validateEnteredAmount(
                '1000',
                createAmountValidationContext({
                    isValueInSats: true,
                }),
            ),
        ).resolves.toBe('1000');
    });

    it('rejects a fraction of a sat in sats mode', async () => {
        await expect(
            validateEnteredAmount('1000.1', createAmountValidationContext({ isValueInSats: true })),
        ).rejects.toMatchObject({ type: 'too-many-decimals' });
    });

    it('accepts a token amount within the token balance when network fees are unavailable', async () => {
        await expect(
            validateEnteredAmount(
                '1',
                createAmountValidationContext({
                    availableBalance: '2',
                    nativeCurrencyAvailableBalance: '0',
                    isTokenFlow: true,
                }),
            ),
        ).resolves.toBe('1');
    });

    it('accepts an entered amount below the normal fee-adjusted max send amount', async () => {
        await expect(
            validateEnteredAmount(
                '0.017',
                createAmountValidationContext({ maxSendAmountByFeeLevel }),
            ),
        ).resolves.toBe('0.017');
    });

    it('accepts an entered amount that only the lowest fee level covers', async () => {
        await expect(
            validateEnteredAmount(
                '0.019',
                createAmountValidationContext({ maxSendAmountByFeeLevel }),
            ),
        ).resolves.toBe('0.019');
    });

    it('reports insufficient balance when entered amount exceeds the max send amount of every fee level', async () => {
        await expect(
            validateEnteredAmount(
                '0.02',
                createAmountValidationContext({ maxSendAmountByFeeLevel }),
            ),
        ).rejects.toMatchObject({ type: 'is-higher-than-balance' });
    });

    it('reports insufficient balance when entered amount exceeds the raw balance without fee information', async () => {
        await expect(
            validateEnteredAmount(
                '0.021',
                createAmountValidationContext({
                    networkFeeInfo: undefined,
                    maxSendAmountByFeeLevel: undefined,
                }),
            ),
        ).rejects.toMatchObject({ type: 'is-higher-than-balance' });
    });

    it('reports insufficient balance when entered amount exceeds the raw balance in sats mode', async () => {
        await expect(
            validateEnteredAmount(
                '2000001',
                createAmountValidationContext({
                    isValueInSats: true,
                    networkFeeInfo: undefined,
                }),
            ),
        ).rejects.toMatchObject({ type: 'is-higher-than-balance' });
    });

    it('reports insufficient balance when a token amount exceeds the token balance', async () => {
        await expect(
            validateEnteredAmount(
                '3',
                createAmountValidationContext({
                    availableBalance: '2',
                    networkFeeInfo: undefined,
                    isTokenFlow: true,
                }),
            ),
        ).rejects.toMatchObject({ type: 'is-higher-than-balance' });
    });
});

describe('sendOutputsFormValidationSchema recipient compose error', () => {
    const composedAddress = 'composed-recipient';
    const missingTrustline: RecipientComposeError = {
        address: composedAddress,
        message: 'The recipient has not added USDC.',
    };
    const belowReserve: RecipientComposeError = {
        address: composedAddress,
        message: 'Recipient account requires minimum reserve to activate.',
        minAmount: '0.01',
    };

    type RecipientComposeErrorCase = {
        description: string;
        recipientComposeError: RecipientComposeError;
        address: string;
        amount: string;
        isRejected: boolean;
    };

    test.each<RecipientComposeErrorCase>([
        {
            description: 'rejects any amount to the recipient missing the trustline',
            recipientComposeError: missingTrustline,
            address: composedAddress,
            amount: '0.015',
            isRejected: true,
        },
        {
            description: 'accepts another recipient than the one missing the trustline',
            recipientComposeError: missingTrustline,
            address: 'other-recipient',
            amount: '0.015',
            isRejected: false,
        },
        {
            description: 'rejects an amount below the reserve of the composed recipient',
            recipientComposeError: belowReserve,
            address: composedAddress,
            amount: '0.005',
            isRejected: true,
        },
        {
            description: 'accepts an amount corrected to the reserve',
            recipientComposeError: belowReserve,
            address: composedAddress,
            amount: '0.01',
            isRejected: false,
        },
        {
            description: 'accepts an amount below the reserve to another recipient',
            recipientComposeError: belowReserve,
            address: 'other-recipient',
            amount: '0.005',
            isRejected: false,
        },
        {
            description: 'rejects any amount when the reserve is unknown',
            recipientComposeError: { ...belowReserve, minAmount: undefined },
            address: composedAddress,
            amount: '0.015',
            isRejected: true,
        },
    ])('$description', async ({ recipientComposeError, address, amount, isRejected }) => {
        const validation = sendOutputsFormValidationSchema.validateAt(
            'outputs[0].amount',
            { ...formValues, outputs: [{ ...formValues.outputs[0], address, amount }] },
            {
                context: createAmountValidationContext({
                    recipientComposeErrorRef: { current: recipientComposeError },
                }),
            },
        );

        if (isRejected) {
            await expect(validation).rejects.toMatchObject({
                message: recipientComposeError.message,
            });
        } else {
            await expect(validation).resolves.toBe(amount);
        }
    });

    it('sees an error written right before trigger without a re-render', async () => {
        const recipientComposeErrorRef: SendFormFormContext['recipientComposeErrorRef'] = {};
        const { result } = await renderHookWithBasicProvider(() =>
            useForm<SendOutputsFormValues, SendFormFormContext>({
                validation: sendOutputsFormValidationSchema,
                context: createAmountValidationContext({ recipientComposeErrorRef }),
                defaultValues: {
                    outputs: [
                        { ...formValues.outputs[0], address: composedAddress, amount: '0.015' },
                    ],
                },
            }),
        );

        await act(async () => {
            await expect(result.current.trigger('outputs.0.amount')).resolves.toBe(true);

            recipientComposeErrorRef.current = missingTrustline;

            await expect(result.current.trigger('outputs.0.amount')).resolves.toBe(false);
        });

        expect(result.current.getFieldState('outputs.0.amount').error?.message).toBe(
            missingTrustline.message,
        );
    });
});
