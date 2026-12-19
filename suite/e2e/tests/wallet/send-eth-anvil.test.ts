import { type Hash, formatEther, isAddressEqual, parseEther } from 'viem';

import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { localizeNumber } from '@trezor/utils';

import { formatAddressWithNewlines, toCompactAmountWithSymbol } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const ethSymbol = asNetworkSymbol('eth');
const accountLabel = 'EVM #1';
// Seeds and addresses generated for this test, so neither side has mainnet history that the fork
// would carry over. Public test seeds do: balances, tokens, even EIP-7702 delegations.
const mnemonic = 'lava trip guilt grit violin illness bike meadow engage clutch pizza away';
// EVM #1 of the mnemonic above (m/44'/60'/0'/0/0)
const senderAddress = '0xc58062A48aCb6Cc1928E0DD7810B03cBC387ecA7';
const recipientAddress = '0xb872C226B395E8c4070182AD0486ba0AF5767Fe4';
const formattedRecipientAddress = formatAddressWithNewlines(recipientAddress);
const fundedAmount = '1';
const sendAmount = '0.1';
const formattedSendAmount = `${localizeNumber(sendAmount)} ETH`;

test.describe('Send ETH on a mainnet fork', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic } });

    test.beforeEach(async ({ page, anvil, onboardingPage, settingsPage, walletPage }) => {
        await anvil.setBalance(senderAddress, parseEther(fundedAmount));
        await page.clock.install();
        await onboardingPage.completeOnboarding();
        await settingsPage.changeNetworks({
            enableNetworks: [anvil.networkToEnable],
        });
        await walletPage.openAccount({ symbol: ethSymbol });
    });

    test(
        'User can send ETH and the transfer is executed on chain',
        { annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
        async ({ anvil, device, devicePrompt, walletPage, tradingPage, toastSection, page }) => {
            const recipientBalanceBefore = await anvil.getBalance(recipientAddress);
            const senderNonceBefore = await anvil.getTransactionCount(senderAddress);

            await expect(walletPage.accountAssetBalance(ethSymbol)).toHaveText(
                toCompactAmountWithSymbol(`${fundedAmount} ETH`),
            );

            await test.step('Fill in a Send form', async () => {
                await walletPage.openSendFormButton.click();
                await walletPage.assetPicker
                    .sendOption({ accountSymbol: ethSymbol, accountType: 'normal', index: 0 })
                    .click();
                await tradingPage.sendAddressInput.fill(recipientAddress);
                await tradingPage.sendAmountInput.fill(sendAmount);
            });

            const { gasLimit, maxFeePerGas, maxPriorityFeePerGasRounded, maxFeePerGasRounded } =
                await tradingPage.fees.getStandardFeeWorkaround();
            const { ethereumMaximumFee, errorMessageMaxCalculation } =
                tradingPage.fees.calculateEthereumMaxFee({ gasLimit, maxFeePerGas });

            await test.step('Verify Recipient address', async () => {
                await tradingPage.sendButton.click();
                await expect(devicePrompt.header.accountLabel).toHaveText(accountLabel);
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [transformAddress(recipientAddress, 'evmTetragrams')],
                        actions: { right_button: 'Continue' },
                    },
                    T3T1: {
                        header: { title: 'Address', subtitle: 'Recipient' },
                        body: [transformAddress(recipientAddress, 'evmTetragrams')],
                    },
                });
            });

            await test.step('Verify Total including fee', async () => {
                await devicePrompt.waitForPromptAndClick();
                // Suite lists the outputs only once the device moves past the recipient screen.
                await expect(devicePrompt.outputValueOf('address')).toHaveText(
                    formattedRecipientAddress,
                );
                await expect(devicePrompt.header.gasLimitValue).toHaveText(gasLimit);
                await expect(devicePrompt.header.feePerGasValue).toHaveText(maxFeePerGasRounded);
                await expect(devicePrompt.header.priorityFeeValue).toHaveText(
                    maxPriorityFeePerGasRounded,
                );
                await expect(devicePrompt.cryptoAmountOf('amount')).toHaveText(sendAmount);
                await expect(
                    devicePrompt.cryptoAmountOf('fee'),
                    errorMessageMaxCalculation,
                ).toHaveText(ethereumMaximumFee);
                const maxFeeWrapped = device.wrapText(`${ethereumMaximumFee} ETH`, {
                    isAmount: true,
                });
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Send' },
                        body: [['Amount'], [formattedSendAmount], ['Maximum fee'], maxFeeWrapped],
                        actions: { right_button: 'Hold to sign' },
                    },
                    T3T1: {
                        header: { title: 'Summary' },
                        body: [['Amount'], [formattedSendAmount], ['Maximum fee'], maxFeeWrapped],
                    },
                });
            });

            await test.step('Sign and broadcast the transaction', async () => {
                await devicePrompt.waitForPromptAndConfirm();
                await page.expectReduxObjectToEqual('wallet.send.serializedTx.symbol', ethSymbol);
                await devicePrompt.sendButton.click();
                await toastSection.verifyTxSentToast({
                    account: accountLabel,
                    amount: formattedSendAmount,
                });
            });

            await test.step('Transfer is executed on chain', async () => {
                await expect
                    .poll(
                        () => anvil.getBalance(recipientAddress),
                        'recipient should receive the sent amount',
                    )
                    .toBe(recipientBalanceBefore + parseEther(sendAmount));
                expect(await anvil.getTransactionCount(senderAddress)).toBe(senderNonceBefore + 1);
            });

            await test.step('Suite shows the confirmed transaction and new balance', async () => {
                await toastSection.openTxSentDetailsAndWaitForConfirmation();
                const txid = (await tradingPage.transactionDetailModalTxid.innerText()) as Hash;
                const receipt = await anvil.getTransactionReceipt(txid);
                expect(receipt.status).toBe('success');
                expect(isAddressEqual(receipt.from, senderAddress)).toBe(true);
                expect(receipt.to && isAddressEqual(receipt.to, recipientAddress)).toBe(true);
                // Amount and fee sit at the bottom of the modal, below the fold.
                await walletPage.transactionDetailFee.scrollIntoViewIfNeeded();
                await expect(walletPage.transactionDetailAmount).toHaveText(
                    `–${localizeNumber(sendAmount)}`,
                );
                await expect(walletPage.transactionDetailFee).toHaveText(
                    `–${localizeNumber(formatEther(receipt.gasUsed * receipt.effectiveGasPrice))}`,
                );
                // The transaction toast can cover the close button.
                await page.keyboard.press('Escape');
                await expect(tradingPage.transactionDetailModalTxid).toBeHidden();
                await walletPage.openAccount({ symbol: ethSymbol });
                const senderBalanceAfter = await anvil.getBalance(senderAddress);
                await expect(walletPage.accountAssetBalance(ethSymbol)).toHaveText(
                    toCompactAmountWithSymbol(`${formatEther(senderBalanceAfter)} ETH`),
                );
            });
        },
    );
});

test.describe(
    'Send ETH on a mainnet fork, history from Blockbook',
    { tag: ['@T3W1', '@T3T1'] },
    () => {
        test.use({ deviceSetup: { mnemonic } });

        test.beforeEach(
            async ({ page, anvil, anvilBlockbook, onboardingPage, settingsPage, walletPage }) => {
                await anvil.setBalance(senderAddress, parseEther(fundedAmount));
                await page.clock.install();
                await onboardingPage.completeOnboarding();
                await settingsPage.changeNetworks({
                    enableNetworks: [anvilBlockbook.networkToEnable],
                });
                await walletPage.openAccount({ symbol: ethSymbol });
            },
        );

        // Some runs show Suite's default Blockbook connection as disconnected while the account's
        // own connection keeps working. Recorded on every run until the cause is known.
        test.afterEach(async ({ page, anvil, anvilBlockbook }, testInfo) => {
            const backendState = {
                suite: await page.getReduxObject('wallet.blockchain.eth'),
                blockbook: await anvilBlockbook.getStatus().catch(error => `${error}`),
                anvilBlockNumber: Number(await anvil.getBlockNumber()),
            };
            await testInfo.attach('backend-state.json', {
                body: JSON.stringify(backendState, null, 2),
                contentType: 'application/json',
            });
        });

        test(
            'User sees the sent transaction in history after coming back to the account',
            { annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
            async ({
                page,
                anvilBlockbook,
                dashboardPage,
                devicePrompt,
                toastSection,
                tradingPage,
                walletPage,
            }) => {
                await test.step('Send ETH', async () => {
                    await walletPage.openSendFormButton.click();
                    await walletPage.assetPicker
                        .sendOption({ accountSymbol: ethSymbol, accountType: 'normal', index: 0 })
                        .click();
                    await tradingPage.sendAddressInput.fill(recipientAddress);
                    await tradingPage.sendAmountInput.fill(sendAmount);
                    await tradingPage.sendButton.click();
                    await devicePrompt.waitForPromptAndClick();
                    await devicePrompt.waitForPromptAndConfirm();
                    await page.expectReduxObjectToEqual(
                        'wallet.send.serializedTx.symbol',
                        ethSymbol,
                    );
                    await devicePrompt.sendButton.click();
                    await toastSection.verifyTxSentToast({
                        account: accountLabel,
                        amount: formattedSendAmount,
                    });
                });

                await test.step('Blockbook indexes the transfer', async () => {
                    await expect
                        .poll(
                            async () => (await anvilBlockbook.getAddress(senderAddress)).txs,
                            'Blockbook should index the sent transaction',
                        )
                        .toBe(1);
                });

                await test.step('Leave the account and come back', async () => {
                    await dashboardPage.navigateTo();
                    await walletPage.openAccount({ symbol: ethSymbol });
                    await walletPage.filterEvmNetwork(ethSymbol);
                });

                await test.step('History shows the confirmed transaction', async () => {
                    // Suite's own copy of a sent transaction is pending; only Blockbook's carries a
                    // block, so a single confirmed row is the one Blockbook served.
                    await expect(async () => {
                        await page.clock.fastForward('00:30');
                        await expect(walletPage.pendingTransactionHeading).toBeHidden();
                        await expect(walletPage.transactionItem).toHaveCount(1);
                    }, 'Suite should show the transaction confirmed').toPass({ timeout: 60_000 });
                    const shownRecipient = await walletPage.transactionAddress.first().innerText();
                    expect(shownRecipient.replace(/\s/g, '')).toContain(recipientAddress.slice(-4));
                    await walletPage.transactionItem.scrollIntoViewIfNeeded();
                    // History can come from before a dropped connection, so it alone does not prove
                    // Suite is still talking to Blockbook.
                    await expect(
                        walletPage.backendDisconnectedBanner,
                        'Suite should stay connected to Blockbook',
                    ).toBeHidden();
                });

                await test.step('Transaction detail shows what Blockbook indexed', async () => {
                    await walletPage.transactionItemHeading(0).click();
                    await expect(toastSection.txDetailsConfirmed).toHaveTranslation(
                        'TR_CONFIRMED_TX',
                    );
                    await walletPage.transactionDetailFee.scrollIntoViewIfNeeded();
                    await expect(walletPage.transactionDetailAmount).toHaveText(
                        `–${localizeNumber(sendAmount)}`,
                    );
                    await expect(walletPage.transactionDetailFee).toBeVisible();
                });
            },
        );
    },
);
