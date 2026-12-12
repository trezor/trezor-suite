import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { toCompactAmount } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { YIELD_NEW_BLOCK, YIELD_VAULTS } from '../../support/mocks/yieldMock';
import { confirmUsdcExit, usdcPosition } from '../../support/mocks/yieldSettlement';
import { createTestAnnotation } from '../../support/reporters/annotations';

const { usdcPrime } = YIELD_VAULTS;
const REDEEM_SHARES_AMOUNT = '3';
// REDEEM_SHARES_AMOUNT × pricePerShare (1.005607422297114)
const REDEEM_PAYOUT_AMOUNT = '3.016822';
// YIELD_USDC_VAULT_SHARE_TOKEN.balance (18 decimals) converted to units
const REDEEM_MAX_SHARES_AMOUNT = '9.944238455556494216';
const REDEEM_MAX_FEE = '0.00010840280031 ETH';
// USDC in ETH_MOCKED_ACCOUNT.tokens; six decimals make the dashboard render it money-like.
const USDC_DECIMALS = 6;

const REDEEM_TXID = '0x4444444444444444444444444444444444444444444444444444444444444444';

test.describe('stablecoin yield redeem', { tag: ['@webOnly', '@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        },
    });

    test.beforeEach(async ({ onboardingPage, settingsPage, blockbookMock, yieldMock }) => {
        await onboardingPage.completeOnboarding();
        await blockbookMock.start('eth');
        blockbookMock.setBroadcastTxid(REDEEM_TXID);
        blockbookMock.updateAccountState(usdcPosition);
        await yieldMock.start();
        await settingsPage.changeNetworks({
            enableNetworks: [
                {
                    symbol: asNetworkSymbol('eth'),
                    backend: { type: 'blockbook', url: blockbookMock.url },
                },
            ],
        });
    });

    test(
        'User can redeem part of the vault position after changing Max',
        { annotation: createTestAnnotation({ stream: TestStream.Earn }) },
        async ({
            yieldSection,
            yieldFlowSection,
            txSimulationModal,
            devicePrompt,
            blockbookMock,
            yieldMock,
        }) => {
            await test.step('Open the withdraw form', async () => {
                await yieldSection.earnMenuButton.click();
                await yieldSection.withdrawButton(usdcPrime.id).click();
            });

            await test.step('Max switches the amount input into trSHUSDCp shares', async () => {
                await expect(yieldFlowSection.amountUnit).toHaveText('USDC');
                await yieldFlowSection.maxButton.click();

                await expect(yieldFlowSection.amountUnit).toHaveText('trSHUSDCp');
                await expect(yieldFlowSection.amountInput).toHaveValue(REDEEM_MAX_SHARES_AMOUNT);
                await expect(yieldFlowSection.withdrawButton).toBeVisible();
                await expect(yieldFlowSection.maxWithdrawInfoBanner).toHaveTranslation(
                    'TR_EARN_YIELD_MAX_WITHDRAW_INFO',
                    { values: { receiptTokenSymbol: 'trSHUSDCp' } },
                );
            });

            await test.step(`Redeem ${REDEEM_SHARES_AMOUNT} trSHUSDCp shares`, async () => {
                await yieldMock.mockUsdcRedeem({
                    shares: REDEEM_SHARES_AMOUNT,
                    payout: REDEEM_PAYOUT_AMOUNT,
                });
                await yieldFlowSection.amountInput.fill(REDEEM_SHARES_AMOUNT);
                await yieldFlowSection.withdrawButton.click();

                await expect(txSimulationModal.sentAsset(0)).toHaveText(
                    `Sending ${REDEEM_SHARES_AMOUNT} trSHUSDCp`,
                );
                await expect(txSimulationModal.receivedAsset(0)).toHaveText(
                    `Receiving ${REDEEM_PAYOUT_AMOUNT} USDC`,
                );
                await txSimulationModal.confirmButton.click();

                await yieldFlowSection.confirmUsdcRedemption(REDEEM_SHARES_AMOUNT, REDEEM_MAX_FEE);

                await devicePrompt.sendButton.click();

                await expect(yieldFlowSection.withdrawnToast).toBeVisible();
                confirmUsdcExit(blockbookMock, {
                    txid: REDEEM_TXID,
                    method: 'redeem',
                    shares: REDEEM_SHARES_AMOUNT,
                    payout: REDEEM_PAYOUT_AMOUNT,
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
            });

            await test.step('Dashboard shows the reduced position', async () => {
                await yieldFlowSection.backToOverviewButton.click();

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
