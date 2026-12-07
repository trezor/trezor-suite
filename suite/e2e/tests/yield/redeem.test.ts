import { events } from '@suite-common/analytics';
import { PROD_STAKING_SYMBOLS, asNetworkSymbol } from '@suite-common/wallet-config';
import { TestStream } from '@trezor/e2e-utils';

import ETH_BASE_TX from '../../fixtures/staking/eth-base-tx.json';
import ETH_STAKE_CONFIRMED_TX from '../../fixtures/staking/eth-stake-confirmed-tx.json';
import { toCompactAmount } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { ETH_MOCKED_ACCOUNT } from '../../support/mocks/eth-endpoints';
import {
    YIELD_NEW_BLOCK,
    YIELD_USDC_VAULT_SHARE_TOKEN,
    YIELD_VAULTS,
} from '../../support/mocks/yieldMock';
import { createTestAnnotation } from '../../support/reporters/annotations';

const { usdcPrime } = YIELD_VAULTS;
const YIELD_USDC_VAULT_DISPLAY_NAME = ['Trezor Steakhouse', '\n', 'USDC Prime Vault'];
const REDEEM_SHARES_AMOUNT = '3';
// REDEEM_SHARES_AMOUNT × pricePerShare (1.005607422297114)
const REDEEM_PAYOUT_AMOUNT = '3.016822';
// YIELD_USDC_VAULT_SHARE_TOKEN.balance (18 decimals) converted to units
const REDEEM_MAX_SHARES_AMOUNT = '9.944238455556494216';
const REDEEM_MAX_FEE = '0.00010840280031 ETH';
// USDC in ETH_MOCKED_ACCOUNT.tokens; six decimals make the dashboard render it money-like.
const USDC_DECIMALS = 6;

type BuildEthAccountTokensParams = {
    usdcBalance: string;
    shareBalance: string;
};

const buildEthAccountTokens = ({ usdcBalance, shareBalance }: BuildEthAccountTokensParams) => [
    ...ETH_MOCKED_ACCOUNT.tokens.map(token =>
        token.symbol === 'USDC' ? { ...token, balance: usdcBalance } : token,
    ),
    { ...YIELD_USDC_VAULT_SHARE_TOKEN, balance: shareBalance },
];

const VAULT_CONTEXT = { networkSymbol: 'eth', vaultId: usdcPrime.id };
const REDEEM_CONTEXT = { ...VAULT_CONTEXT, action: 'continue', operation: 'redeem' };
const APY_BREAKDOWN = usdcPrime.apyBreakdown.analyticsAttribute;
const DASHBOARD_CONTEXT = {
    hasYieldPosition: 'true',
    hasStakingPosition: 'true',
    hasClaimBanner: 'false',
    availableVaultCount: String(Object.keys(YIELD_VAULTS).length),
    availableStakingCount: String(PROD_STAKING_SYMBOLS.length),
    hasShowMore: 'false',
};

const REDEEM_TXID = '0x4444444444444444444444444444444444444444444444444444444444444444';

test.describe('stablecoin yield redeem', { tag: ['@webOnly', '@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        },
    });

    test.beforeEach(
        async ({ analytics, onboardingPage, settingsPage, blockbookMock, yieldMock }) => {
            await analytics.interceptAnalytics();
            await onboardingPage.completeOnboarding();
            await blockbookMock.start('eth');
            blockbookMock.setBroadcastTxid(REDEEM_TXID);
            blockbookMock.updateAccountState({
                txs: 3,
                nonce: '2',
                transactions: [ETH_STAKE_CONFIRMED_TX, ETH_BASE_TX],
                tokens: buildEthAccountTokens({
                    usdcBalance: '990000000',
                    shareBalance: YIELD_USDC_VAULT_SHARE_TOKEN.balance,
                }),
            });
            await yieldMock.start();
            await settingsPage.changeNetworks({
                enableNetworks: [
                    {
                        symbol: asNetworkSymbol('eth'),
                        backend: { type: 'blockbook', url: blockbookMock.url },
                    },
                ],
            });
        },
    );

    test(
        'User can redeem yield vault shares using the max button',
        { annotation: createTestAnnotation({ stream: TestStream.Earn }) },
        async ({
            analytics,
            page,
            yieldSection,
            yieldFlowSection,
            txSimulationModal,
            devicePrompt,
            device,
            blockbookMock,
            yieldMock,
        }) => {
            const earnEntryEvents = analytics.trackEvents(events.yieldEarnEntryEvent.name);
            const dashboardReadyEvents = analytics.trackEvents(events.earnDashboardReadyEvent.name);
            const navigateEvents = analytics.trackEvents(events.yieldNavigateEvent.name);
            const interactionEvents = analytics.trackEvents(events.yieldInteractionEvent.name);
            const withdrawEvents = analytics.trackEvents(events.yieldWithdrawEvent.name);

            await test.step('Open the withdraw form', async () => {
                await yieldSection.earnMenuButton.click();
                await earnEntryEvents.expectNext({ from: 'settings-coins' });
                await dashboardReadyEvents.expectNext(DASHBOARD_CONTEXT);
                await yieldSection.withdrawButton(usdcPrime.id).click();
                await navigateEvents.expectNext({
                    ...VAULT_CONTEXT,
                    action: 'continue',
                    from: 'earn-dashboard',
                    to: 'withdraw-form',
                });
            });

            await test.step('Max switches the amount input into trSHUSDCp shares', async () => {
                await expect(yieldFlowSection.amountUnit).toHaveText('USDC');
                await yieldFlowSection.maxButton.click();
                await interactionEvents.expectNext({
                    ...VAULT_CONTEXT,
                    element: 'withdraw-max',
                    value: 'asset',
                });

                await expect(yieldFlowSection.amountUnit).toHaveText('trSHUSDCp');
                await expect(yieldFlowSection.amountInput).toHaveValue(REDEEM_MAX_SHARES_AMOUNT);
                await expect(yieldFlowSection.redeemButton).toBeVisible();
                await expect(yieldFlowSection.withdrawButton).toBeHidden();
                await expect(yieldFlowSection.maxWithdrawInfoBanner).toHaveTranslation(
                    'TR_EARN_YIELD_MAX_WITHDRAW_INFO',
                    { values: { receiptTokenSymbol: 'trSHUSDCp' } },
                );
            });

            await test.step(`Redeem ${REDEEM_SHARES_AMOUNT} trSHUSDCp shares`, async () => {
                await yieldMock.mockUsdcRedeem();
                await yieldFlowSection.amountInput.fill(REDEEM_SHARES_AMOUNT);
                await yieldFlowSection.redeemButton.click();
                await withdrawEvents.expectNext({
                    ...REDEEM_CONTEXT,
                    type: 'withdraw',
                    deviceStatus: 'connected',
                    wrappedNative: 'false',
                    apyBreakdown: APY_BREAKDOWN,
                });

                await expect(txSimulationModal.sentAsset(0)).toHaveText(
                    `Sending ${REDEEM_SHARES_AMOUNT} trSHUSDCp`,
                );
                await expect(txSimulationModal.receivedAsset(0)).toHaveText(
                    `Receiving ${REDEEM_PAYOUT_AMOUNT} USDC`,
                );
                await txSimulationModal.confirmButton.click();
                await withdrawEvents.expectNext({
                    ...REDEEM_CONTEXT,
                    type: 'tx-simulation-modal',
                });

                await devicePrompt.confirmOnDevicePromptIsShown();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Redeem' },
                        body: [['Review details to', '\n', 'redeem from vault.']],
                        actions: { right_button: 'Confirm' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Redeem' },
                        body: [['Redeem from'], YIELD_USDC_VAULT_DISPLAY_NAME],
                        actions: { right_button: 'Continue' },
                    },
                });
                await device.pressYes();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Redeem' },
                        body: [
                            ['Redeem amount'],
                            [`${REDEEM_SHARES_AMOUNT} trSHUSDCp`],
                            ['Chain'],
                            ['Ethereum'],
                        ],
                        actions: { right_button: 'Continue' },
                    },
                });
                await device.pressYes();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('fee')).toHaveText(
                    REDEEM_MAX_FEE,
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Redeem' },
                        body: [
                            ['Maximum fee'],
                            device.wrapText(REDEEM_MAX_FEE, { isAmount: true }),
                        ],
                        actions: { right_button: 'Hold to sign' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();

                blockbookMock.updateAccountState({
                    txs: 4,
                    nonce: '3',
                    tokens: buildEthAccountTokens({
                        usdcBalance: '993016822',
                        shareBalance: '6944238455556494216',
                    }),
                });
                await devicePrompt.sendButton.click();

                await expect(yieldFlowSection.withdrawnToast).toBeVisible();

                await yieldFlowSection.pendingTransactionId.click();
                await interactionEvents.expectNext({
                    ...VAULT_CONTEXT,
                    element: 'pending-tx-open',
                    value: 'redeem',
                });
                await expect(yieldFlowSection.transactionDetailTxid).toHaveText(REDEEM_TXID);
                await page.modalCloseButton.click();

                blockbookMock.updateAccountState({
                    transactions: [
                        { ...ETH_STAKE_CONFIRMED_TX, txid: REDEEM_TXID },
                        ETH_STAKE_CONFIRMED_TX,
                        ETH_BASE_TX,
                    ],
                });
                await blockbookMock.sendNewBlockNotification(YIELD_NEW_BLOCK);

                await expect(yieldFlowSection.flowCompleteHeading).toHaveTranslation(
                    'TR_EARN_YIELD_WITHDRAW_COMPLETE',
                );
                await expect(yieldFlowSection.flowCompleteTransferInputAmount).toHaveText(
                    `${REDEEM_SHARES_AMOUNT}.00 trSHUSDCp`,
                );
                await expect(yieldFlowSection.flowCompleteTransferOutputAmount).toHaveText(
                    `${REDEEM_PAYOUT_AMOUNT} USDC`,
                );
                await withdrawEvents.expectNext({
                    ...REDEEM_CONTEXT,
                    type: 'success',
                    wrappedNative: 'false',
                    apyBreakdown: APY_BREAKDOWN,
                    durationMs: expect.stringMatching(/^\d+$/),
                });
            });

            await test.step('Dashboard shows the reduced position', async () => {
                await yieldFlowSection.backToOverviewButton.click();
                // Redeem runs inside the withdraw flow, so it exits as the withdraw form.
                await navigateEvents.expectNext({
                    ...VAULT_CONTEXT,
                    action: 'continue',
                    from: 'withdraw-form',
                    to: 'earn-dashboard',
                });
                await earnEntryEvents.expectNext({ from: 'earn-yield-withdraw' });
                await dashboardReadyEvents.expectNext(DASHBOARD_CONTEXT);

                await expect(yieldSection.depositedAmount(usdcPrime.id)).toHaveTranslation(
                    'TR_EARN_YIELD_DASHBOARD_DEPOSITED',
                    {
                        values: {
                            amount: toCompactAmount('6.983177', { tokenDecimals: USDC_DECIMALS }),
                            displaySymbol: 'USDC',
                        },
                    },
                );
                await expect(yieldSection.withdrawButton(usdcPrime.id)).toBeVisible();
            });
        },
    );
});
