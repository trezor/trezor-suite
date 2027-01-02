import { type ReactNode } from 'react';

import { mockAddressValidator } from '@suite-common/address/mocks';
import { networksActions, networksReducer } from '@suite-common/networks';
import { mockNetworkMetadata } from '@suite-common/networks/mocks';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { Text } from '@suite-native/atoms';
import { Form, useForm } from '@suite-native/forms';
import { SendStackRoutes } from '@suite-native/navigation';
import { act, fireEvent, renderWithStoreProvider, screen } from '@suite-native/test-utils-store';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { AddressInput } from './AddressInput';
import { sendOutputsFormValidationSchema } from '../sendOutputsFormSchema';

let mockScan: (code: string) => void;
const mockReplace = jest.fn();
const mockPrefillAmount = jest.fn();

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => ({ replace: mockReplace }),
}));
jest.mock('@suite-native/send', () => ({
    SendFormLabelEditable: () => null,
    QrCodeBottomSheetIcon: ({ onCodeScanned }: { onCodeScanned: typeof mockScan }) => {
        mockScan = onCodeScanned;

        return null;
    },
}));
jest.mock('../hooks/useResolvedAddress', () => ({ useResolvedAddress: () => ({}) }));
jest.mock('../hooks/useAddressValidationAlerts/useAddressValidationAlerts', () => ({
    useAddressValidationAlerts: () => ({}),
}));
jest.mock('../hooks/useAddressValidationAlerts/useSolAssociatedTokenAddress', () => ({
    useSolAssociatedTokenAddress: () => ({}),
}));

const USDT = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const ETH_RECIPIENT = '0x73d0385F4d8E00C5e6504C6030F47BF6212736A8';
const SOL_RECIPIENT = 'mvines9iiHiQTysrwkJjGf2gb9Ex9jXJX8ns3qwf2kN';

const usdtCode = `ethereum:${USDT}@1/transfer?address=${ETH_RECIPIENT}&uint256=1234567`;
const usdcCode = `solana:${SOL_RECIPIENT}?amount=5&spl-token=${USDC_MINT}`;
// The letter case is a part of the address, so this is another mint.
const otherMintCode = usdcCode.replace('EPjF', 'EPJF');

const mockAccountWithToken = (symbol: 'eth' | 'sol', token: Partial<TokenInfo>) =>
    mockWalletAccount({ symbol: asNetworkSymbol(symbol), tokens: [token as TokenInfo] });
const ethAccount = mockAccountWithToken('eth', { contract: USDT, decimals: 6 });
const solAccount = mockAccountWithToken('sol', { contract: USDC_MINT, decimals: 6 });

const addressValidator = mockAddressValidator({
    isAddressValid: (_symbol, address) => !address.includes(':'),
});
const onSubmit = jest.fn();

type TestFormProps = { token: string | null; children: ReactNode };

const TestForm = ({ token, children }: TestFormProps) => {
    const form = useForm({
        validation: sendOutputsFormValidationSchema,
        context: { addressValidator, symbol: asNetworkSymbol('eth') },
        defaultValues: { outputs: [{ address: 'previous', amount: '1', token }] },
    });

    const sendForm = { ...form, prefillAmount: mockPrefillAmount };

    return (
        <Form form={sendForm}>
            {children}
            <Text onPress={() => form.handleSubmit(onSubmit)()}>submit</Text>
        </Form>
    );
};

const services = {
    analytics: { report: jest.fn() },
    networks: {
        addressValidator,
        getNamedAddressSupport: () => ({ isSupported: false }),
    },
};

type ScanParams = { account: typeof ethAccount; code: string; token?: string };

const scan = async ({ account, code, token }: ScanParams) => {
    await renderWithStoreProvider(
        <TestForm token={token ?? null}>
            <AddressInput index={0} accountKey={account.key} />
        </TestForm>,
        {
            preloadedState: {
                networks: networksReducer(
                    null,
                    networksActions.setNetworks([mockNetworkMetadata.eth, mockNetworkMetadata.sol]),
                ),
                device: { selectedDevice: { state: { staticSessionId: account.deviceState } } },
                wallet: { accounts: [account], transactions: { transactions: {} } },
            },
            services,
        },
    );
    await act(() => mockScan(code));

    return screen.getByTestId('outputs.0.address').props.value;
};

describe(AddressInput.name, () => {
    beforeEach(() => jest.clearAllMocks());

    it.each([
        ['ERC-20', ethAccount, usdtCode, USDT, ETH_RECIPIENT, '1.234567'],
        ['SPL', solAccount, usdcCode, USDC_MINT, SOL_RECIPIENT, '5'],
    ])(
        'opens the form of the scanned %s token',
        async (_, account, code, tokenContract, initialAddress, initialAmount) => {
            expect(await scan({ account, code })).toBe('previous');

            expect(mockReplace).toHaveBeenCalledWith(SendStackRoutes.SendOutputs, {
                accountKey: account.key,
                tokenContract,
                initialAddress,
                initialAmount,
            });
        },
    );

    it.each([
        ['ERC-20', ethAccount, usdtCode, USDT, ETH_RECIPIENT, '1.234567'],
        ['SPL', solAccount, usdcCode, USDC_MINT, SOL_RECIPIENT, '5'],
    ])(
        'fills in the form already open for the scanned %s token',
        async (_, account, code, token, address, amount) => {
            expect(await scan({ account, code, token })).toBe(address);

            expect(mockPrefillAmount).toHaveBeenCalledWith({ amount, recipientIndex: 0 });
            expect(mockReplace).not.toHaveBeenCalled();
        },
    );

    it.each([
        ['ERC-20 token', 'coin', { ...ethAccount, tokens: [] }, usdtCode, undefined],
        ['ERC-20 token', 'same token', { ...ethAccount, tokens: [] }, usdtCode, USDT],
        ['SPL token', 'coin', { ...solAccount, tokens: [] }, usdcCode, undefined],
        ['SPL token', 'same token', { ...solAccount, tokens: [] }, usdcCode, USDC_MINT],
        ['similar SPL token', 'coin', solAccount, otherMintCode, undefined],
        ['similar SPL token', 'held token', solAccount, otherMintCode, USDC_MINT],
    ])('refuses an unheld %s in the form of the %s', async (_, _form, account, code, token) => {
        expect(await scan({ account, code, token })).toBe(code);

        expect(mockPrefillAmount).not.toHaveBeenCalled();
        expect(mockReplace).not.toHaveBeenCalled();
        await fireEvent.press(screen.getByText('submit'));
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('submits the form again after a usable code', async () => {
        await scan({ account: { ...ethAccount, tokens: [] }, code: usdtCode });
        await act(() => mockScan(`ethereum:${ETH_RECIPIENT}`));

        await fireEvent.press(screen.getByText('submit'));
        expect(onSubmit).toHaveBeenCalled();
    });
});
