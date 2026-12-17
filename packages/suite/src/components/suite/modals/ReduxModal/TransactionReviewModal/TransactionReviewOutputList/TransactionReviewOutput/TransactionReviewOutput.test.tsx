import '@suite-common/test-utils/globalOverrides';

import { screen, within } from '@testing-library/react';

import { messages } from '@suite/intl';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    type Account,
    type StakeFormState,
    type TransactionReviewOutput as TransactionReviewOutputType,
} from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { EARN_YIELD_CLAIM_PROVIDER } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TransactionReviewOutput } from './TransactionReviewOutput';
import { type TransactionReviewOutputProps } from './TransactionReviewOutputProps';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../../mocks/mockInitialAppState';
import { mockTransactionReviewContext } from '../../../../../../../../mocks/mockTransactionReviewContext';
import { TransactionReviewContext } from '../../TransactionReviewContext/TransactionReviewContext';

const modelOneDevice = mockSuiteDevice(undefined, {
    major_version: 1,
    minor_version: 12,
    patch_version: 1,
});

const clearSigningDevice = mockSuiteDevice(undefined, {
    major_version: 2,
    minor_version: 12,
    patch_version: 4,
});

const RECIPIENT = '0x9eA3721B5Bf3b64b4418c38B603154d2D597FAE3';
const CLAIM_DATA = `0x71ee95c0${'00'.repeat(32 * 4)}`;
const WETH_ADDRESS = '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2';
const ADDRESS_WORD = RECIPIENT.slice(2).toLowerCase().padStart(64, '0');
const AMOUNT_WORD = (1000).toString(16).padStart(64, '0');
// deposit(uint256 assets, address receiver) of an ERC-4626 vault.
const VAULT_DEPOSIT_DATA = `0x6e553f65${AMOUNT_WORD}${ADDRESS_WORD}`;
// approve(address spender, uint256 amount).
const APPROVE_DATA = `0x095ea7b3${ADDRESS_WORD}${AMOUNT_WORD}`;
// deposit() of the wrapped native token.
const WRAP_DATA = '0xd0e30db0';

const ethereumAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    accountType: 'normal',
});
const cardanoAccount = mockWalletAccount({ symbol: asNetworkSymbol('ada'), accountType: 'normal' });

type RenderOutputParams = {
    device: TrezorDevice;
    output: TransactionReviewOutputType;
    state: TransactionReviewOutputProps['state'];
    account?: Account;
    transactionData?: string;
    form?: Partial<StakeFormState>;
    /** The contract the transaction calls. */
    to?: string;
};

const renderOutput = ({
    device,
    output,
    state,
    account = ethereumAccount,
    transactionData,
    form,
    to = 'address',
}: RenderOutputParams) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: mockInitialAppState,
    });
    const context = mockTransactionReviewContext({ device, account });

    renderWithProviders(
        services,
        <TransactionReviewContext.Provider
            value={{
                ...context,
                precomposedTx: {
                    ...context.precomposedTx,
                    outputs: [{ address: to, amount: '100000' }],
                },
                precomposedForm: { ...context.precomposedForm, transactionData, ...form },
            }}
        >
            <TransactionReviewOutput output={output} state={state} />
        </TransactionReviewContext.Provider>,
    );
};

const outputValueText = (id: string) =>
    within(screen.getByTestId(`@modal/output-${id}`))
        .getByTestId('@modal/output-value')
        .textContent?.replace(/\s/g, '');

const addressConfirmationNote = () =>
    screen.queryByText(messages.TR_SEND_ADDRESS_CONFIRMATION_NOTE.defaultMessage);

describe('TransactionReviewOutput', () => {
    describe('legacy recipient address', () => {
        it('shows the address instead of the confirmation note on Model One', () => {
            renderOutput({
                device: modelOneDevice,
                output: { type: 'regular_legacy', value: RECIPIENT },
                state: 'active',
            });

            expect(
                screen.getByText(messages.TR_RECIPIENT_ADDRESS.defaultMessage),
            ).toBeInTheDocument();
            expect(addressConfirmationNote()).not.toBeInTheDocument();
            expect(outputValueText('regular_legacy')).toBe(RECIPIENT);
        });

        it('keeps the confirmation note for the legacy row on firmware with the updated send flow', () => {
            renderOutput({
                device: clearSigningDevice,
                account: cardanoAccount,
                output: { type: 'regular_legacy', value: 'addr1qxy' },
                state: 'active',
            });

            expect(addressConfirmationNote()).toBeInTheDocument();
        });

        it('keeps the confirmation note for an unconfirmed address on firmware with the updated send flow', () => {
            renderOutput({
                device: clearSigningDevice,
                output: { type: 'address', value: RECIPIENT },
                state: 'active',
            });

            expect(addressConfirmationNote()).toBeInTheDocument();
        });
    });

    describe('rewards claim', () => {
        it('titles the legacy address row as the claim source and shows the address on Model One', () => {
            renderOutput({
                device: modelOneDevice,
                output: { type: 'regular_legacy', value: RECIPIENT },
                state: 'active',
                transactionData: CLAIM_DATA,
            });

            expect(
                screen.getByText(messages.TR_EARN_YIELD_REVIEW_CLAIM_TITLE.defaultMessage),
            ).toBeInTheDocument();
            expect(addressConfirmationNote()).not.toBeInTheDocument();
            expect(outputValueText('regular_legacy')).toBe(RECIPIENT);
        });

        it('titles the raw calldata row as data on Model One', () => {
            renderOutput({
                device: modelOneDevice,
                output: { type: 'data', value: CLAIM_DATA },
                state: 'unconfirmed',
                transactionData: CLAIM_DATA,
            });

            expect(screen.getByText(messages.DATA.defaultMessage)).toBeInTheDocument();
            expect(
                screen.queryByText(messages.TR_EARN_YIELD_REVIEW_CLAIM_TITLE.defaultMessage),
            ).not.toBeInTheDocument();
            expect(outputValueText('data')).toBe(CLAIM_DATA);
        });

        it('titles the provider row as the claim source on clear-signing firmware', () => {
            renderOutput({
                device: clearSigningDevice,
                output: { type: 'data', value: EARN_YIELD_CLAIM_PROVIDER },
                state: 'active',
                transactionData: CLAIM_DATA,
            });

            expect(
                screen.getByText(messages.TR_EARN_YIELD_REVIEW_CLAIM_TITLE.defaultMessage),
            ).toBeInTheDocument();
            expect(outputValueText('data')).toBe(EARN_YIELD_CLAIM_PROVIDER);
        });
    });

    describe('flows', () => {
        const title = (message: { defaultMessage: string }) =>
            screen.queryByText(message.defaultMessage);

        it('shows a payment as the device does', () => {
            renderOutput({
                device: clearSigningDevice,
                output: { type: 'amount', value: '1000' },
                state: 'active',
            });

            expect(title(messages.TR_AMOUNT_SENT)).toBeInTheDocument();
            expect(screen.getByTestId('@modal/output-amount')).toBeInTheDocument();
        });

        it('says what a stake does in place of the contract address', () => {
            renderOutput({
                device: clearSigningDevice,
                output: { type: 'address', value: RECIPIENT },
                state: 'active',
                form: { stakeType: 'stake' },
            });

            expect(title(messages.TR_STAKE_STAKE)).toBeInTheDocument();
            expect(screen.getByTestId('@modal/output-data')).toBeInTheDocument();
            expect(screen.queryByTestId('@modal/output-address')).not.toBeInTheDocument();
        });

        it('names the vault of a deposit and the chain of its amount', () => {
            renderOutput({
                device: clearSigningDevice,
                output: { type: 'address', value: 'Steakhouse USDC' },
                state: 'confirmed',
                transactionData: VAULT_DEPOSIT_DATA,
            });
            renderOutput({
                device: clearSigningDevice,
                output: { type: 'amount', value: '1000', value2: 'Ethereum' },
                state: 'active',
                transactionData: VAULT_DEPOSIT_DATA,
            });

            expect(title(messages.TR_EARN_YIELD_DEPOSIT_TO)).toBeInTheDocument();
            expect(outputValueText('address')).toBe('SteakhouseUSDC');
            expect(outputValueText('chain')).toBe('Ethereum');
        });

        it('describes an approval and titles its contract as the token', () => {
            renderOutput({
                device: clearSigningDevice,
                output: { type: 'address', value: RECIPIENT },
                state: 'active',
                transactionData: APPROVE_DATA,
            });
            renderOutput({
                device: clearSigningDevice,
                output: { type: 'contract', value: RECIPIENT },
                state: 'active',
                transactionData: APPROVE_DATA,
            });

            expect(title(messages.TR_APPROVE_TITLE)).toBeInTheDocument();
            expect(title(messages.TR_APPROVE_DESCRIPTION)).toBeInTheDocument();
            expect(title(messages.TR_CONTRACT_APPROVE_TITLE)).toBeInTheDocument();
        });

        it('leaves the amount of a wrap without a label of its own', () => {
            renderOutput({
                device: clearSigningDevice,
                output: { type: 'amount', value: '1000' },
                state: 'active',
                transactionData: WRAP_DATA,
                to: WETH_ADDRESS,
            });

            expect(screen.getByTestId('@modal/output-amount')).toBeInTheDocument();
            expect(screen.queryByTestId('@modal/output-headline')).not.toBeInTheDocument();
        });

        it('titles the address of Tron staking for a resource as an address, not a recipient', () => {
            renderOutput({
                device: clearSigningDevice,
                account: mockWalletAccount({
                    symbol: asNetworkSymbol('trx'),
                    accountType: 'normal',
                }),
                output: { type: 'address', value: 'TRecipient' },
                state: 'confirmed',
                form: { tronStaking: { kind: 'freeze', resource: 'energy' } },
            });

            expect(title(messages.TR_ADDRESS)).toBeInTheDocument();
            expect(title(messages.TR_RECIPIENT_ADDRESS)).not.toBeInTheDocument();
        });
    });
});
