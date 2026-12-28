import '@suite-common/test-utils/globalOverrides';

import { useState } from 'react';

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Form } from '@suite/form';
import { toPrecomposedLevels } from '@suite-common/earn-staking';
import { type StakingAmount, type StakingAmountBounds } from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingErrorFeeLevel,
    mockStakingFeeLevels,
} from '@suite-common/earn-staking-common/mocks';
import { type PrecomposedLevels } from '@trezor/network-module-suite-common-types';

import {
    amount,
    createStakingTestState,
    renderStakingTestComponent,
    trxAccount,
    trxProduct,
} from '#src/components/earn/staking/stakingTestState';

import { TronFreezeAmount } from './TronFreezeAmount';
import { TronStakeContext } from '../TronStakeContext';
import { useTronAmountInput } from '../hooks/useTronAmountInput';
import { type TronStakeContextValues } from '../hooks/useTronStakeFlow';
import { useTronStakeForm } from '../hooks/useTronStakeForm';

const AMOUNT_INPUT = '@staking/tron-freeze/amount-input';
const MAX_BUTTON = '@staking/tron-freeze/max-button';
const AMOUNT_ERROR = '@staking/tron-freeze/amount-error';
const RESERVE_LEFT_BANNER = '@staking/tron-freeze/reserve-left-banner';
const RESERVE_RECOMMENDED_BANNER = '@staking/tron-freeze/reserve-recommended-banner';

const RESERVE_MESSAGE = 'We recommend leaving 0.5 TRX so you can pay voting fees.';
const BALANCE_TOO_LOW_MESSAGE =
    "Your balance doesn't cover the minimum stake of 1 TRX, the 0.5 TRX left for voting fees and the network fee.";

// The account holds 100 TRX, of which the product leaves the reserve of 0.5 TRX.
const amountBounds = { min: amount('1000000'), max: amount('99500000') };

const PRICE_FEE_BUTTON = 'price-fee';

const pricedLevels = toPrecomposedLevels(mockComposedStakingStep());

// The level as the product composes it once the fee leaves less than the reserve.
const reserveErrorLevels = toPrecomposedLevels(
    mockComposedStakingStep({
        feeLevels: mockStakingFeeLevels({
            normal: mockStakingErrorFeeLevel({
                error: 'amount-above-maximum',
                errorMessage: {
                    id: 'TR_EARN_TRON_RESERVE_RECOMMENDED_FOR_VOTING',
                    values: { amount: '0.5', networkDisplaySymbol: 'TRX' },
                },
            }),
        }),
        unsignedTx: null,
    }),
);
const TOP_UP_BUTTON = 'top-up';

type HarnessProps = {
    composedLevels?: PrecomposedLevels;
    /** The most the balance freezes at the fee, named once the test prices it. */
    pricedMaxAmount?: StakingAmount;
    initialBounds?: StakingAmountBounds;
    /** The bounds of the product once the test tops the balance up. */
    toppedUpBounds?: StakingAmountBounds;
};

const Harness = ({
    composedLevels,
    pricedMaxAmount,
    initialBounds = amountBounds,
    toppedUpBounds = initialBounds,
}: HarnessProps) => {
    const form = useTronStakeForm({ account: trxAccount, flow: 'stake' });
    const amountInput = useTronAmountInput({ account: trxAccount, methods: form.methods });
    const [maxAmount, setMaxAmount] = useState<StakingAmount | null>(null);
    const [bounds, setBounds] = useState(initialBounds);

    // The freeze amount reads the form, the bounds and the priced level alone.
    const context = {
        account: trxAccount,
        form,
        amountInput,
        amountBounds: bounds,
        actions: { pendingTxid: null, productId: trxProduct.id },
        fees: { composedLevels, maxAmount },
    } as unknown as TronStakeContextValues;

    return (
        <TronStakeContext.Provider value={context}>
            <Form form={form.methods} formState={form.methods.formState}>
                <TronFreezeAmount />
            </Form>
            <button
                type="button"
                data-testid={PRICE_FEE_BUTTON}
                onClick={() => setMaxAmount(pricedMaxAmount ?? null)}
            />
            <button
                type="button"
                data-testid={TOP_UP_BUTTON}
                onClick={() => setBounds(toppedUpBounds)}
            />
        </TronStakeContext.Provider>
    );
};

const renderAmount = (props: HarnessProps = {}) =>
    renderStakingTestComponent(<Harness {...props} />, {
        state: createStakingTestState({ accounts: [trxAccount] }),
    });

describe('TronFreezeAmount', () => {
    it('sets the most the product freezes on Max and says what it left for the vote', async () => {
        const user = userEvent.setup();

        renderAmount({ composedLevels: pricedLevels });
        await user.click(screen.getByTestId(MAX_BUTTON));

        expect(screen.getByTestId(AMOUNT_INPUT)).toHaveValue('99.5');
        expect(screen.getByTestId(RESERVE_LEFT_BANNER)).toBeInTheDocument();
        expect(screen.queryByTestId(AMOUNT_ERROR)).not.toBeInTheDocument();
    });

    it('does not say the reserve is left before the freeze is priced', async () => {
        const user = userEvent.setup();

        renderAmount();
        await user.click(screen.getByTestId(MAX_BUTTON));

        expect(screen.getByTestId(AMOUNT_INPUT)).toHaveValue('99.5');
        expect(screen.queryByTestId(RESERVE_LEFT_BANNER)).not.toBeInTheDocument();
    });

    it('says the balance is too low on Max when the fee leaves less than the minimum stake', async () => {
        const user = userEvent.setup();

        renderAmount({ composedLevels: reserveErrorLevels });
        await user.click(screen.getByTestId(MAX_BUTTON));

        expect(await screen.findByTestId(AMOUNT_ERROR)).toHaveTextContent(BALANCE_TOO_LOW_MESSAGE);
        expect(screen.queryByTestId(RESERVE_LEFT_BANNER)).not.toBeInTheDocument();
    });

    it('says the balance is too low when no amount fits beside the reserve', async () => {
        const user = userEvent.setup();

        renderAmount({ initialBounds: { min: amount('1000000'), max: amount('700000') } });
        await user.click(screen.getByTestId(MAX_BUTTON));

        expect(await screen.findByTestId(AMOUNT_ERROR)).toHaveTextContent(BALANCE_TOO_LOW_MESSAGE);
        expect(screen.queryByTestId(RESERVE_LEFT_BANNER)).not.toBeInTheDocument();
    });

    it('follows the most the balance freezes once the fee is priced, while Max is on', async () => {
        const user = userEvent.setup();

        renderAmount({ pricedMaxAmount: amount('99232000') });
        await user.click(screen.getByTestId(MAX_BUTTON));
        await user.click(screen.getByTestId(PRICE_FEE_BUTTON));

        expect(await screen.findByDisplayValue('99.232')).toBe(screen.getByTestId(AMOUNT_INPUT));
    });

    it('leaves a typed amount be when the priced fee names a lower maximum', async () => {
        const user = userEvent.setup();

        renderAmount({ pricedMaxAmount: amount('99232000') });
        await user.type(screen.getByTestId(AMOUNT_INPUT), '50');
        await user.click(screen.getByTestId(PRICE_FEE_BUTTON));

        expect(screen.getByTestId(AMOUNT_INPUT)).toHaveValue('50');
    });

    it('refuses an amount that leaves less than the reserve, where it used to recommend it', async () => {
        const user = userEvent.setup();

        renderAmount();
        await user.type(screen.getByTestId(AMOUNT_INPUT), '99.8');

        expect(await screen.findByTestId(AMOUNT_ERROR)).toHaveTextContent(RESERVE_MESSAGE);
        expect(screen.queryByTestId(RESERVE_RECOMMENDED_BANNER)).not.toBeInTheDocument();
    });

    it('accepts an amount it refused once a top-up makes room for it beside the reserve', async () => {
        const user = userEvent.setup();

        renderAmount({
            initialBounds: { min: amount('1000000'), max: amount('700000') },
            toppedUpBounds: { min: amount('1000000'), max: amount('1000000') },
        });
        await user.type(screen.getByTestId(AMOUNT_INPUT), '1');

        expect(await screen.findByTestId(AMOUNT_ERROR)).toHaveTextContent(BALANCE_TOO_LOW_MESSAGE);

        await user.click(screen.getByTestId(TOP_UP_BUTTON));

        await waitFor(() => {
            expect(screen.queryByTestId(AMOUNT_ERROR)).not.toBeInTheDocument();
        });
        expect(screen.getByTestId(AMOUNT_INPUT)).toHaveValue('1');
    });

    it('refuses an amount under the minimum stake of the product', async () => {
        const user = userEvent.setup();

        renderAmount();
        await user.type(screen.getByTestId(AMOUNT_INPUT), '0.5');

        expect(await screen.findByTestId(AMOUNT_ERROR)).toHaveTextContent('1 TRX');
    });

    it('shows the reserve the priced fee eats into under a typed amount', async () => {
        const user = userEvent.setup();

        renderAmount({ composedLevels: reserveErrorLevels, pricedMaxAmount: amount('99232000') });
        await user.type(screen.getByTestId(AMOUNT_INPUT), '99.4');
        await user.click(screen.getByTestId(PRICE_FEE_BUTTON));

        expect(await screen.findByTestId(AMOUNT_ERROR)).toHaveTextContent(RESERVE_MESSAGE);
    });
});
