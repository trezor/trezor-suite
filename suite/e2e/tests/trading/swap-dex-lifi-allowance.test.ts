import { maxUint256, parseUnits } from 'viem';

import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { ALLOWANCE_READ_ERROR } from '../../support/mocks/trading/tradingChainBackend';
import type { TradingPage } from '../../support/pageObjects/trading/tradingPage';
import { createTestAnnotation } from '../../support/reporters/annotations';

const ethSymbol = asNetworkSymbol('eth');
const accountIndex = 2;
const tokenDecimals = 6;
const currentAllowance = parseUnits('1', tokenDecimals);
const amountAboveAllowance = '2';
const amountWithinAllowance = '0.5';

type FillDexSwapFormParams = {
    tradingPage: TradingPage;
    tokenSymbol: 'USDT' | 'USDC';
    amount: string;
    dexProvider: string;
};

const fillDexSwapForm = async ({
    tradingPage,
    tokenSymbol,
    amount,
    dexProvider,
}: FillDexSwapFormParams) => {
    await tradingPage.fillSwapForm({
        amount,
        sellAsset: {
            networkSymbol: ethSymbol,
            tokenSymbol,
            searchFilter: tokenSymbol,
            networkFilter: 'eth',
            accountIndex,
        },
        buyAsset: { assetCryptoId: getCryptoId(ethSymbol) },
        selectReceiveAddress: async () => {
            await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                symbol: ethSymbol,
                atIndex: accountIndex,
            });
        },
    });
    await tradingPage.quotes.waitForSync();
    await expect(tradingPage.quotes.selectedProviderName).toHaveText(dexProvider);
};

const openSwapReviewWithoutApproval = async ({
    tradingPage,
    dexProvider,
}: Pick<FillDexSwapFormParams, 'tradingPage' | 'dexProvider'>) => {
    await tradingPage.clickSwapBestOfferWithRetry();
    await expect(tradingPage.confirmation.provider).toHaveText(dexProvider);
    await expect(tradingPage.approvalSteps.approvalStep('approve')).toHaveCount(0);
};

test.describe('Trading - DEX swap allowance states (LI.FI)', { tag: ['@T3T1', '@T3W1'] }, () => {
    // Needs USDT and USDC (≥ 2 each) and ETH for fees on Ethereum #3 of the hidden wallet.
    // Skipped on CI in Currents until that wallet is funded.
    // For local runs switch the mnemonic to a seed you funded yourself and set its passphrase in PASSPHRASE.
    test.use({
        deviceSetup: {
            mnemonic: 'mnemonic_academic',
            passphrase_protection: true,
        },
    });

    test.beforeEach(
        async ({ onboardingPage, dashboardPage, settingsPage, walletPage, tradingMock }) => {
            tradingMock.setTradeFlow('swap');
            await tradingMock.setQuoteProvider('lifi');
            const ethBackend = await tradingMock.startBackend(ethSymbol);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [{ symbol: ethSymbol, backend: ethBackend }],
            });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.PASSPHRASE!);
            await walletPage.openSwapTrading({ symbol: ethSymbol, atIndex: accountIndex });
        },
    );

    test(
        'USDT allowance too low requires a revoke before the approval',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ tradingPage, devicePrompt, device, tradingMock, tradingResponses }) => {
            const dexProvider = await tradingResponses.swap.companyName('lifi');
            await tradingMock.setAllowance({
                amount: currentAllowance,
                decimals: tokenDecimals,
                chain: 'ok',
                approvalRequired: true,
            });

            await test.step('Select a USDT to ETH LI.FI offer above the allowance', async () => {
                await fillDexSwapForm({
                    tradingPage,
                    tokenSymbol: 'USDT',
                    amount: amountAboveAllowance,
                    dexProvider,
                });
                await expect(tradingPage.swapBestOfferButton).toHaveTranslation('TR_CONTINUE');
            });

            await test.step('Approval steps start with revoke, then approve, then swap', async () => {
                await tradingPage.swapBestOfferButton.click();
                await tradingPage.approvalSteps.expectStepOrder('revoke', 'approve', 'swap');
                await expect(tradingPage.approvalSteps.approvalStep('increase')).toHaveCount(0);
            });

            await test.step('Device shows the USDT revocation', async () => {
                await tradingPage.approvalSteps.continueButton('revoke').click();
                await devicePrompt.confirmOnDevicePromptIsShown();
                await devicePrompt.waitForPromptAndClick();
                await device.pressYes();

                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Token revocation' },
                        body: [['Token'], ['USDT'], ['Chain'], ['Ethereum']],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Revoke' },
                    },
                });
                await device.pressYes();
                await devicePrompt.waitForFinalPromptAndConfirm();
                await devicePrompt.sendButton.click();
            });

            await test.step('Revoke stays pending and approve waits for it', async () => {
                await expect(tradingPage.approvalSteps.continueButton('revoke')).toHaveTranslation(
                    'TR_EXCHANGE_APPROVAL_FORM_REVOKING_APPROVAL',
                );
                await expect(tradingPage.approvalSteps.continueButton('revoke')).toBeDisabled();
                await expect(tradingPage.approvalSteps.transactionId('revoke')).toHaveAttribute(
                    'id',
                    tradingMock.lastBroadcastTxid,
                );
                await expect(tradingPage.approvalSteps.approvalStep('approve')).toBeVisible();
                await expect(tradingPage.approvalSteps.continueButton('approve')).toHaveCount(0);
            });
        },
    );

    test(
        'USDC allowance too low is increased without a revoke',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ tradingPage, devicePrompt, device, tradingMock, tradingResponses }) => {
            const dexProvider = await tradingResponses.swap.companyName('lifi');
            await tradingMock.setAllowance({
                amount: currentAllowance,
                decimals: tokenDecimals,
                chain: 'ok',
                approvalRequired: true,
            });

            await test.step('Select a USDC to ETH LI.FI offer above the allowance', async () => {
                await fillDexSwapForm({
                    tradingPage,
                    tokenSymbol: 'USDC',
                    amount: amountAboveAllowance,
                    dexProvider,
                });
                await expect(tradingPage.swapBestOfferButton).toHaveTranslation('TR_CONTINUE');
            });

            await test.step('Approval steps are increase, then swap', async () => {
                await tradingPage.swapBestOfferButton.click();
                await tradingPage.approvalSteps.expectStepOrder('increase', 'swap');
                await expect(tradingPage.approvalSteps.approvalStep('revoke')).toHaveCount(0);
                await expect(tradingPage.approvalSteps.approvalStep('approve')).toHaveCount(0);
            });

            await test.step('Device shows the increased USDC allowance', async () => {
                await tradingPage.approvalSteps.continueButton('increase').click();
                await devicePrompt.confirmOnDevicePromptIsShown();
                await devicePrompt.waitForPromptAndClick();
                await device.pressYes();

                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Token approval' },
                        body: [
                            ['Amount allowance'],
                            [`${amountAboveAllowance} USDC`],
                            ['Chain'],
                            ['Ethereum'],
                        ],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Approve' },
                    },
                });
                await device.pressYes();
                await devicePrompt.waitForFinalPromptAndConfirm();
                await devicePrompt.sendButton.click();
            });

            await test.step('Increase stays pending', async () => {
                await expect(
                    tradingPage.approvalSteps.continueButton('increase'),
                ).toHaveTranslation('TR_EXCHANGE_APPROVAL_FORM_CONFIRMING_APPROVAL');
                await expect(tradingPage.approvalSteps.continueButton('increase')).toBeDisabled();
                await expect(tradingPage.approvalSteps.transactionId('increase')).toHaveAttribute(
                    'id',
                    tradingMock.lastBroadcastTxid,
                );
            });
        },
    );

    test(
        'Allowance covering the amount goes straight to the swap',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ tradingPage, tradingMock, tradingResponses }) => {
            const dexProvider = await tradingResponses.swap.companyName('lifi');
            await tradingMock.setAllowance({
                amount: currentAllowance,
                decimals: tokenDecimals,
                chain: 'ok',
                approvalRequired: false,
            });

            await test.step('Select a USDC to ETH LI.FI offer within the allowance', async () => {
                await fillDexSwapForm({
                    tradingPage,
                    tokenSymbol: 'USDC',
                    amount: amountWithinAllowance,
                    dexProvider,
                });
                await expect(tradingPage.swapBestOfferButton).toHaveTranslation('TR_TRADING_SWAP');
                await expect(tradingPage.manageApprovalButton).toBeVisible();
            });

            await test.step('Swap opens the swap review without approval steps', async () => {
                await openSwapReviewWithoutApproval({ tradingPage, dexProvider });
            });
        },
    );

    test(
        'Unlimited allowance skips the approval, also for a follow-up swap',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ tradingPage, tradingMock, tradingResponses }) => {
            const dexProvider = await tradingResponses.swap.companyName('lifi');
            await tradingMock.setAllowance({
                amount: maxUint256,
                decimals: tokenDecimals,
                chain: 'ok',
                approvalRequired: false,
            });

            await test.step('First swap opens the swap review without approval steps', async () => {
                await fillDexSwapForm({
                    tradingPage,
                    tokenSymbol: 'USDC',
                    amount: amountAboveAllowance,
                    dexProvider,
                });
                await expect(tradingPage.swapBestOfferButton).toHaveTranslation('TR_TRADING_SWAP');
                await openSwapReviewWithoutApproval({ tradingPage, dexProvider });
            });

            await test.step('Follow-up swap to the same spender skips the approval again', async () => {
                await tradingPage.backButton.click();
                await tradingPage.quotes.waitForSync();
                await expect(tradingPage.quotes.selectedProviderName).toHaveText(dexProvider);
                await expect(tradingPage.swapBestOfferButton).toHaveTranslation('TR_TRADING_SWAP');
                await openSwapReviewWithoutApproval({ tradingPage, dexProvider });
            });
        },
    );

    test(
        'Failed chain read falls back to the provider allowance',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({ onboardingPage, tradingPage, tradingMock, tradingResponses }) => {
            const dexProvider = await tradingResponses.swap.companyName('lifi');
            await onboardingPage.enableDebugMode();
            await tradingMock.setAllowance({
                amount: currentAllowance,
                decimals: tokenDecimals,
                chain: 'error',
                approvalRequired: true,
            });

            await test.step('Select a USDC to ETH LI.FI offer above the allowance', async () => {
                await fillDexSwapForm({
                    tradingPage,
                    tokenSymbol: 'USDC',
                    amount: amountAboveAllowance,
                    dexProvider,
                });
                await expect(tradingPage.swapBestOfferButton).toHaveTranslation('TR_CONTINUE');
            });

            await test.step('Allowance source info shows the provider and the chain error', async () => {
                await tradingPage.openAllowanceDebugTooltip();
                await expect(tradingPage.allowanceDebugTooltip).toContainTranslation(
                    'TR_EXCHANGE_ALLOWANCE_SOURCE_PROVIDER',
                );
                await expect(tradingPage.allowanceDebugTooltip).toContainText(ALLOWANCE_READ_ERROR);
            });

            await test.step('Approval steps follow the provider allowance', async () => {
                await tradingPage.swapBestOfferButton.click();
                await tradingPage.approvalSteps.expectStepOrder('increase', 'swap');
            });
        },
    );
});
