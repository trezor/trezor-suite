import {
    type Hash,
    erc20Abi,
    erc4626Abi,
    formatUnits,
    parseEther,
    parseEventLogs,
    parseUnits,
} from 'viem';

import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { getIndexOrThrow } from '@trezor/utils';

import { toCompactAmount } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import {
    USDC_CONTRACT,
    YIELD_USDC_VAULT_ADDRESS,
    YIELD_USDC_VAULT_DISPLAY_NAME,
    YIELD_VAULTS,
} from '../../support/mocks/yieldMock';
import { createTestAnnotation } from '../../support/reporters/annotations';

const ethSymbol = asNetworkSymbol('eth');
// A seed generated for this test, so its address has no mainnet history: no tokens, allowances or
// vault shares that the fork would carry over.
const mnemonic = 'depart coconut stage worth exact secret swap dose sheriff lizard mercy aware';
// Ethereum #1 of the mnemonic above (m/44'/60'/0'/0/0)
const ownerAddress = '0x55B55c9480f8bA8a848d14b395f9147260aa7e2b';
const warmUpAddress = '0x000000000000000000000000000000000000d3a1';
const usdcDecimals = 6;
const fundedUsdc = parseUnits('1000', usdcDecimals);
const depositAmount = '10';
const depositSubunits = parseUnits(depositAmount, usdcDecimals);
const { usdcPrime } = YIELD_VAULTS;
// Suite learns about confirmations by polling, so the clock is moved on until it sees one.
const CONFIRMATION_FAST_FORWARD = '00:30';
const CONFIRMATION_TIMEOUT = 60_000;

test.describe('stablecoin yield on a mainnet fork', { tag: ['@webOnly', '@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic } });

    test.beforeEach(async ({ anvil, onboardingPage, settingsPage, walletPage, yieldMock }) => {
        // Native balance before discovery, so Suite finds the account.
        await anvil.setBalance(ownerAddress, parseEther('1'));

        await test.step('Warm up the fork with the vault deposit state', async () => {
            await anvil.fundErc20(USDC_CONTRACT, warmUpAddress, depositSubunits);
            await anvil.writeContractAs(warmUpAddress, {
                address: USDC_CONTRACT,
                abi: erc20Abi,
                functionName: 'approve',
                args: [YIELD_USDC_VAULT_ADDRESS, depositSubunits],
            });
            await anvil.estimateContractGasAs(warmUpAddress, {
                address: YIELD_USDC_VAULT_ADDRESS,
                abi: erc4626Abi,
                functionName: 'deposit',
                args: [depositSubunits, warmUpAddress],
            });
        });

        await onboardingPage.completeOnboarding();
        // Vault metadata and the Blockaid simulation stay mocked; the transactions are real.
        await yieldMock.start();
        await settingsPage.changeNetworks({
            enableNetworks: [anvil.networkToEnable],
        });
        await walletPage.openAccount({ symbol: ethSymbol });
        // USDC only once Suite watches the account: on evm-rpc it learns about tokens from Transfer
        // logs in new blocks, while its scan of older blocks goes through the fork's upstream RPC.
        await anvil.fundErc20(USDC_CONTRACT, ownerAddress, fundedUsdc);
    });

    test(
        'User can deposit USDC and redeem the entire position on chain',
        { annotation: createTestAnnotation({ stream: TestStream.Earn }) },
        async ({
            page,
            anvil,
            walletPage,
            yieldSection,
            yieldFlowSection,
            earnNutshellModal,
            yieldConsentModal,
            txSimulationModal,
            devicePrompt,
            device,
            yieldMock,
            toastSection,
        }) => {
            const sharesBefore = await anvil.readErc20Balance(
                YIELD_USDC_VAULT_ADDRESS,
                ownerAddress,
            );

            await test.step('Open the USDC Prime vault deposit', async () => {
                await yieldSection.earnMenuButton.click();
                const ethAccountName = await walletPage
                    .accountLabel({ symbol: ethSymbol, type: 'normal', atIndex: 0 })
                    .innerText();
                await expect(yieldSection.accountLabel(usdcPrime.id)).toHaveText(ethAccountName);
                // The worker polls for new transfers every 10 s in real time, out of page.clock's reach.
                await expect(yieldSection.depositNowButton(usdcPrime.id)).toBeVisible({
                    timeout: 30_000,
                });
                await yieldSection.clickDepositNow(usdcPrime.id);
                await earnNutshellModal.continueButton.click();
                await yieldConsentModal.acknowledgeCheckbox.click();
                await yieldConsentModal.confirmButton.click();
            });

            await test.step('Approve USDC spending', async () => {
                await page.clock.install();
                await yieldMock.mockUsdcDeposit();

                await yieldFlowSection.amountInput.fill(depositAmount);
                await yieldFlowSection.approveButton.click();
                await yieldFlowSection.approveModalContinueButton.click();
                await devicePrompt.confirmOnDevicePromptIsShown();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Token approval' },
                        body: [['Review details to', '\n', 'approve token', '\n', 'spending.']],
                        actions: { right_button: 'Continue' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Token approval' },
                        body: [YIELD_USDC_VAULT_DISPLAY_NAME],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Approve to' },
                    },
                });
                await device.pressYes();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Token approval' },
                        body: [['Amount allowance'], ['10 USDC'], ['Chain'], ['Ethereum']],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Approve' },
                    },
                });
                await device.pressYes();
                const approveMaxFee = await devicePrompt
                    .cryptoAmountWithSymbolOf('fee')
                    .innerText();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Token approval' },
                        body: [['Maximum fee'], device.wrapText(approveMaxFee, { isAmount: true })],
                        actions: { right_button: 'Hold to sign' },
                    },
                    T3T1: {
                        header: { title: 'Summary' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
                await devicePrompt.sendButton.click();
                await expect(toastSection.approvedMessage).toHaveTranslation('TOAST_TX_APPROVED');
            });

            await test.step('Approval is executed on chain', async () => {
                await expect
                    .poll(
                        () =>
                            anvil.readErc20Allowance(
                                USDC_CONTRACT,
                                ownerAddress,
                                YIELD_USDC_VAULT_ADDRESS,
                            ),
                        'vault should be allowed to spend the approved amount',
                    )
                    .toBe(depositSubunits);
                await expect(async () => {
                    await page.clock.fastForward(CONFIRMATION_FAST_FORWARD);
                    await expect(yieldFlowSection.approvedAmount).toHaveText(
                        `${depositAmount} USDC`,
                    );
                }, 'Suite should pick up the confirmed approval').toPass({
                    timeout: CONFIRMATION_TIMEOUT,
                });
            });

            await test.step('Deposit USDC', async () => {
                await yieldFlowSection.depositButton.click();
                await expect(txSimulationModal.sentAsset(0)).toHaveText(
                    `Sending ${depositAmount} USDC`,
                );
                await txSimulationModal.confirmButton.click();
                await devicePrompt.confirmOnDevicePromptIsShown();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Deposit' },
                        body: [['Review details to', '\n', 'deposit to vault.']],
                        actions: { right_button: 'Confirm' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Deposit' },
                        body: [['Deposit to'], YIELD_USDC_VAULT_DISPLAY_NAME],
                        actions: { right_button: 'Continue' },
                    },
                });
                await device.pressYes();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Deposit' },
                        body: [['Deposit amount'], ['10 USDC'], ['Chain'], ['Ethereum']],
                        actions: { right_button: 'Continue' },
                    },
                });
                await device.pressYes();
                const depositMaxFee = await devicePrompt
                    .cryptoAmountWithSymbolOf('fee')
                    .innerText();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Deposit' },
                        body: [['Maximum fee'], device.wrapText(depositMaxFee, { isAmount: true })],
                        actions: { right_button: 'Hold to sign' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
                await devicePrompt.sendButton.click();
                await expect(toastSection.yieldDeposit).toBeVisible();
            });

            await test.step('Deposit is executed on chain', async () => {
                await expect
                    .poll(
                        () => anvil.readErc20Balance(USDC_CONTRACT, ownerAddress),
                        'deposited USDC should leave the account',
                    )
                    .toBe(fundedUsdc - depositSubunits);
                await expect(
                    anvil.readErc20Allowance(USDC_CONTRACT, ownerAddress, YIELD_USDC_VAULT_ADDRESS),
                ).resolves.toBe(0n);
            });

            await test.step('Suite shows the completed deposit', async () => {
                const sharesAfter = await anvil.readErc20Balance(
                    YIELD_USDC_VAULT_ADDRESS,
                    ownerAddress,
                );
                expect(sharesAfter, 'vault should mint shares for the deposit').toBeGreaterThan(
                    sharesBefore,
                );
                const { symbol, decimals } =
                    await anvil.readErc20Metadata(YIELD_USDC_VAULT_ADDRESS);
                const mintedShares = formatUnits(sharesAfter - sharesBefore, decimals);

                await expect(async () => {
                    await page.clock.fastForward(CONFIRMATION_FAST_FORWARD);
                    await expect(yieldFlowSection.flowCompleteHeading).toHaveTranslation(
                        'TR_EARN_YIELD_DEPOSIT_COMPLETE',
                    );
                }, 'Suite should pick up the confirmed deposit').toPass({
                    timeout: CONFIRMATION_TIMEOUT,
                });
                await expect(yieldFlowSection.flowCompleteStatus).toHaveTranslation(
                    'TR_EARN_YIELD_COMPLETED',
                );
                await expect(yieldFlowSection.flowCompleteTransferInputAmount).toHaveText(
                    `${depositAmount} USDC`,
                );
                // The vault mints shares at its real on-chain price, which differs from the price
                // per share in the (mocked) yield metadata Suite estimated with before signing.
                // The completed deposit shows the minted amount from the confirmed transaction,
                // not that estimate (#35873). The symbol is the vault's own, read from chain.
                await expect(yieldFlowSection.flowCompleteTransferOutputAmount).toHaveText(
                    `${toCompactAmount(mintedShares, { tokenDecimals: decimals })} ${symbol}`,
                );
            });

            await test.step('Returning to the dashboard shows the deposited position', async () => {
                await yieldFlowSection.backToOverviewButton.click();
                await expect(async () => {
                    await page.clock.fastForward(CONFIRMATION_FAST_FORWARD);
                    await expect(yieldSection.withdrawButton(usdcPrime.id)).toBeVisible();
                }, 'Suite should list the vault position').toPass({
                    timeout: CONFIRMATION_TIMEOUT,
                });
                await expect(yieldSection.depositMoreButton(usdcPrime.id)).toBeVisible();
                await expect(yieldSection.depositNowButton(usdcPrime.id)).toBeHidden();
            });

            await test.step('Redeem Max without editing the share amount', async () => {
                const shares = await anvil.readErc20Balance(YIELD_USDC_VAULT_ADDRESS, ownerAddress);
                const { decimals } = await anvil.readErc20Metadata(YIELD_USDC_VAULT_ADDRESS);
                const amount = formatUnits(shares, decimals);
                const preview = await anvil.readContract({
                    address: YIELD_USDC_VAULT_ADDRESS,
                    abi: erc4626Abi,
                    functionName: 'previewRedeem',
                    args: [shares],
                });
                expect(preview).toBeGreaterThan(0n);
                await yieldMock.mockUsdcRedeem({
                    shares: amount,
                    payout: formatUnits(preview, usdcDecimals),
                });
                await yieldSection.withdrawButton(usdcPrime.id).click();
                await yieldFlowSection.maxButton.click();
                await expect(yieldFlowSection.amountInput).toHaveValue(amount);
                await yieldFlowSection.withdrawButton.click();
                await txSimulationModal.confirmButton.click();
                await yieldFlowSection.confirmUsdcRedemption(amount);

                // Keep the transaction pending so the receipt belongs to the exact exit Suite sent.
                let hash: Hash;
                await anvil.setAutomine(false);
                try {
                    await devicePrompt.sendButton.click();
                    await expect.poll(() => anvil.getPendingTransactionHashes()).toHaveLength(1);
                    hash = getIndexOrThrow(await anvil.getPendingTransactionHashes(), 0);
                    await anvil.mine(3);
                } finally {
                    await anvil.setAutomine(true);
                }

                const receipt = await anvil.getTransactionReceipt(hash);
                expect(receipt.status).toBe('success');
                const withdrawals = parseEventLogs({
                    abi: erc4626Abi,
                    eventName: 'Withdraw',
                    logs: receipt.logs.filter(
                        log => log.address.toLowerCase() === YIELD_USDC_VAULT_ADDRESS.toLowerCase(),
                    ),
                });
                expect(withdrawals).toHaveLength(1);
                const { args } = getIndexOrThrow(withdrawals, 0);
                expect(args.owner.toLowerCase()).toBe(ownerAddress.toLowerCase());
                expect(args.receiver.toLowerCase()).toBe(ownerAddress.toLowerCase());
                expect(args.shares).toBe(shares);
                expect(args.assets).toBeGreaterThanOrEqual(preview);
                await expect(anvil.readErc20Balance(USDC_CONTRACT, ownerAddress)).resolves.toBe(
                    fundedUsdc - depositSubunits + args.assets,
                );
                await expect(
                    anvil.readErc20Balance(YIELD_USDC_VAULT_ADDRESS, ownerAddress),
                ).resolves.toBe(0n);
            });

            await test.step('The fully redeemed position leaves the dashboard', async () => {
                await expect(async () => {
                    await page.clock.fastForward(CONFIRMATION_FAST_FORWARD);
                    await expect(yieldFlowSection.flowCompleteHeading).toHaveTranslation(
                        'TR_EARN_YIELD_WITHDRAW_COMPLETE',
                    );
                }).toPass({ timeout: CONFIRMATION_TIMEOUT });
                await yieldFlowSection.backToOverviewButton.click();
                await expect(async () => {
                    await page.clock.fastForward(CONFIRMATION_FAST_FORWARD);
                    await expect(yieldSection.depositNowButton(usdcPrime.id)).toBeVisible();
                }).toPass({ timeout: CONFIRMATION_TIMEOUT });
                await expect(yieldSection.withdrawButton(usdcPrime.id)).toBeHidden();
                await expect(yieldSection.depositedAmount(usdcPrime.id)).toBeHidden();
            });
        },
    );
});
