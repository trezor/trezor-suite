import { asNetworkSymbol } from '@suite-common/wallet-config';
import { asAmountSubunit, subunitsToUnits } from '@suite-common/wallet-utils';
import { TestStream } from '@trezor/e2e-utils';
import { Model } from '@trezor/trezor-user-env-link';
import { BigNumber, localizeNumber } from '@trezor/utils';

import { formatAddressWithNewlines, toCompactAmount } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const solSymbol = asNetworkSymbol('sol');
const accountLabel = 'Solana #1';
// Seed and addresses generated for this test, so neither side has mainnet history or tokens that
// the fork would read through. Public test seeds do.
const mnemonic = 'breeze settle south design brass whisper fiction teach fence police stamp pulp';
// Solana #1 of the mnemonic above (m/44'/501'/0'/0')
const senderAddress = 'AcjHrUFDd7shACaayUf2FtTQCKTtFZfAwjn6EiJSWMV3';
const recipientAddress = 'Dm15TtWT7NDVydArmyxW4FzDR92BdmeF1upG98Umqfqs';
const fundedLamports = 1_000_000_000n;
const sendLamports = 100_000_000n;

const toSol = (lamports: bigint | number) =>
    subunitsToUnits({
        value: asAmountSubunit(new BigNumber(lamports.toString())),
        symbol: solSymbol,
    }).toFixed();

const sendAmount = toSol(sendLamports);
const formattedSendAmount = `${localizeNumber(sendAmount)} SOL`;

test.describe('Send SOL on a mainnet fork', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic } });

    test.beforeEach(async ({ page, surfpool, onboardingPage, settingsPage, walletPage }) => {
        await surfpool.setBalance(senderAddress, fundedLamports);
        await page.clock.install();
        await onboardingPage.completeOnboarding();
        await settingsPage.changeNetworks({ enableNetworks: [surfpool.networkToEnable] });
        await walletPage.openAccount({ symbol: solSymbol });
    });

    // What Suite reported and what reached the fork, so a failed run explains itself in the CI log.
    // Only types and statuses: notifications and blockchain state also carry txids and amounts.
    test.afterEach(async ({ page, surfpool }, testInfo) => {
        if (testInfo.status === testInfo.expectedStatus) return;
        const notifications: { type: string }[] = await page
            .getReduxObject('notifications')
            .catch(() => []);
        const blockchain = await page.getReduxObject('wallet.blockchain.sol').catch(() => ({}));
        const signatures = await surfpool.getSignaturesForAddress(senderAddress).catch(() => []);
        const state = {
            suiteNotificationTypes: notifications.map(({ type }) => type),
            suiteBackend: {
                connected: blockchain.connected,
                blockHeight: blockchain.blockHeight,
            },
            senderTransactions: signatures.map(({ confirmationStatus, err }) => ({
                confirmationStatus,
                failed: err !== null,
            })),
        };
        const body = JSON.stringify(state, null, 2);
        await testInfo.attach('chain-state.json', { body, contentType: 'application/json' });
        console.warn(`[send-sol-surfpool] state after failure:\n${body}`);
    });

    test(
        'User can send SOL and the transfer is executed on chain',
        { annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
        async ({ surfpool, device, devicePrompt, walletPage, tradingPage, toastSection }) => {
            await expect(walletPage.balanceOfAccount({ symbol: solSymbol })).toHaveText(
                toCompactAmount(toSol(fundedLamports)),
            );

            await test.step('Fill in a Send form', async () => {
                await walletPage.openSendFormButton.click();
                await tradingPage.sendAddressInput.fill(recipientAddress);
                await tradingPage.sendAmountInput.fill(sendAmount);
            });

            await expect(tradingPage.fees.maxFee).not.toBeEmpty();
            const fee = await tradingPage.fees.maxFee.innerText();

            await test.step('Verify Recipient address', async () => {
                await tradingPage.sendButton.click();
                await expect(devicePrompt.header.accountLabel).toHaveText(accountLabel);
                await expect(device).toShowOnDisplay({
                    [Model.T3W1]: {
                        header: { title: 'Recipient' },
                        body: [transformAddress(recipientAddress, 'fourTetragrams')],
                        actions: { right_button: 'Continue' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
            });

            await test.step('Verify Amount and Transaction fee', async () => {
                // Suite lists the outputs only once the device moves past the recipient screen.
                await expect(devicePrompt.outputValueOf('address')).toHaveText(
                    formatAddressWithNewlines(recipientAddress),
                );
                await expect(devicePrompt.cryptoAmountOf('fee')).toHaveText(fee);
                await expect(device).toShowOnDisplay({
                    [Model.T3W1]: {
                        header: { title: 'Send' },
                        body: [
                            ['Amount'],
                            device.wrapText(formattedSendAmount, { wrapByWords: true }),
                            ['Transaction fee'],
                            device.wrapText(`${fee} SOL`, { wrapByWords: true }),
                        ],
                        actions: { right_button: 'Hold to sign' },
                    },
                    [Model.T3T1]: {
                        header: { title: 'Summary' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
            });

            await test.step('Sign and broadcast the transaction', async () => {
                if (device.model !== Model.T3W1) {
                    await device.expectToContainOnDisplay('Sign transaction');
                    await devicePrompt.waitForPromptAndClick();
                }
                await devicePrompt.sendButton.click();
                // Suite reports the send once the transaction is finalized, 31 blocks after it
                // lands: about 13 s at the fork's 400 ms slots.
                await toastSection.verifyTxSentToast({
                    account: accountLabel,
                    amount: formattedSendAmount,
                    timeout: 30_000,
                });
            });

            await test.step('Transfer is executed on chain', async () => {
                await expect
                    .poll(
                        () => surfpool.getBalance(recipientAddress),
                        'recipient should receive the sent amount',
                    )
                    .toBe(sendLamports);
            });

            await test.step('Suite shows the confirmed transaction and new balance', async () => {
                await toastSection.openTxSentDetailsAndWaitForConfirmation();
                const signature = await tradingPage.transactionDetailModalTxid.innerText();
                const transaction = await surfpool.getTransaction(signature);
                expect(transaction?.meta?.err).toBeNull();
                const signers = transaction?.transaction.message.accountKeys
                    .filter(key => key.signer)
                    .map(key => key.pubkey);
                expect(signers).toEqual([senderAddress]);

                const feeLamports = BigInt(transaction?.meta?.fee ?? 0);
                // Amount and fee sit at the bottom of the modal, below the fold. For Solana the
                // amount is what left the account, fee included.
                await walletPage.transactionDetailFee.scrollIntoViewIfNeeded();
                await expect(walletPage.transactionDetailAmount).toHaveText(
                    `–${localizeNumber(toSol(sendLamports + feeLamports))}`,
                );
                await expect(walletPage.transactionDetailFee).toHaveText(
                    `–${localizeNumber(toSol(feeLamports))}`,
                );
                const senderBalanceAfter = await surfpool.getBalance(senderAddress);
                expect(senderBalanceAfter).toBe(fundedLamports - sendLamports - feeLamports);
                await expect(walletPage.balanceOfAccount({ symbol: solSymbol })).toHaveText(
                    toCompactAmount(toSol(senderBalanceAfter)),
                );
            });
        },
    );
});
