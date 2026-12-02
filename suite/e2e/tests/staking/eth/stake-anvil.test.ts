import { formatEther, parseAbi, parseEther } from 'viem';

import { asNetworkSymbol } from '@suite-common/wallet-config';
import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';

import { expect, test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

const ethSymbol = asNetworkSymbol('eth');
// A seed generated for this test, so its address has no mainnet staking position for the fork to
// carry over.
const mnemonic = 'window tissue project exist scrub now say asthma typical local wisdom dilemma';
// Ethereum #1 of the mnemonic above (m/44'/60'/0'/0/0)
const ownerAddress = '0x76D983E4973D0691e9B08FFc10D4C75581D99163';
const warmUpAddress = '0x000000000000000000000000000000000000d3a2';
const fundedAmount = '1';
const stakeAmount = '0.1';
const stakeWei = parseEther(stakeAmount);

// Everstake on Ethereum mainnet: Suite stakes into the pool and reads balances from accounting.
const EVERSTAKE_POOL = '0xD523794C879D9eC028960a231F866758e405bE34';
const EVERSTAKE_ACCOUNTING = '0x7a7f0b3c23C23a31cFcb0c44709be70d4D545c6e';
const EVERSTAKE_POOL_ABI = parseAbi(['function stake(uint64 source) payable']);
const EVERSTAKE_ACCOUNTING_ABI = parseAbi([
    'function pendingBalanceOf(address account) view returns (uint256)',
    'function pendingDepositedBalanceOf(address account) view returns (uint256)',
    'function autocompoundBalanceOf(address account) view returns (uint256)',
]);
// A stake that fills waiting withdrawals becomes pool shares at once, which round down by a few wei.
const SHARE_ROUNDING_WEI = 1_000n;
// Suite learns about confirmations by polling, so the clock is moved on until it sees one.
const CONFIRMATION_TIMEOUT = 60_000;

test.describe('ETH staking on a mainnet fork', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ deviceSetup: { mnemonic } });

    test.beforeEach(
        async ({
            anvil,
            onboardingPage,
            settingsPage,
            walletPage,
            earnStakingApiMock: _earnStakingApiMock,
        }) => {
            // Native balance before discovery, so Suite finds the account.
            await anvil.setBalance(ownerAddress, parseEther(fundedAmount));

            await test.step('Warm up the fork with the pool stake state', async () => {
                await anvil.setBalance(warmUpAddress, parseEther(fundedAmount));
                await anvil.estimateContractGasAs(warmUpAddress, {
                    address: EVERSTAKE_POOL,
                    abi: EVERSTAKE_POOL_ABI,
                    functionName: 'stake',
                    args: [1n],
                    value: stakeWei,
                });
            });

            await onboardingPage.completeOnboarding();
            // APY and validator queue stay mocked; the stake and the pool balances are real.
            await settingsPage.changeNetworks({ enableNetworks: [anvil.networkToEnable] });
            await walletPage.openAccount({ symbol: ethSymbol });
        },
    );

    test(
        'User can stake ETH with Everstake and the stake is executed on chain',
        {
            annotation: createTestAnnotation({
                testCase: 'Stakes ETH from a clean account and checks the pool position on chain.',
                category: TestCategory.ETH,
                priority: TestPriority.Critical,
                stream: TestStream.Earn,
            }),
        },
        async ({ page, anvil, device, devicePrompt, stakingSection }) => {
            const readAccounting = (
                functionName:
                    'pendingBalanceOf' | 'pendingDepositedBalanceOf' | 'autocompoundBalanceOf',
            ) =>
                anvil.readContract({
                    address: EVERSTAKE_ACCOUNTING,
                    abi: EVERSTAKE_ACCOUNTING_ABI,
                    functionName,
                    args: [ownerAddress],
                });
            const readPosition = async () => {
                const [pendingBalance, pendingDepositedBalance, autocompoundBalance] =
                    await Promise.all([
                        readAccounting('pendingBalanceOf'),
                        readAccounting('pendingDepositedBalanceOf'),
                        readAccounting('autocompoundBalanceOf'),
                    ]);

                // How Suite splits the dashboard: pending, then what is already earning.
                return {
                    pending: pendingBalance + pendingDepositedBalance,
                    staked: autocompoundBalance,
                };
            };

            await test.step('Staking dashboard starts empty', async () => {
                await page.clock.install();
                await stakingSection.stakingTabButton.click();
                await expect(stakingSection.stakingEmptyCard).toBeVisible();
                await expect(stakingSection.stakingDashboardCard).toBeHidden();
            });

            await test.step('Open and fill staking form', async () => {
                await stakingSection.startStakingButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_IN_A_NUTSHELL');
                await stakingSection.continueButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKE_TOKEN', {
                    values: { symbol: 'ETH' },
                });
                await stakingSection.everstakeAcknowledgeCheckbox.click();
                await stakingSection.confirmButton.click();
                await stakingSection.cryptoInput.fill(stakeAmount);
            });

            await test.step('Initiate staking and confirm on device', async () => {
                await stakingSection.continueButton.click();
                await stakingSection.acknowledgeCheckbox.click();
                await stakingSection.confirmAndStakeButton.click();

                await expect(devicePrompt.outputValueOf('data')).toHaveTranslation(
                    'TR_STAKE_ON_EVERSTAKE',
                    { values: { symbol: 'ETH' } },
                );
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Stake' },
                        body: [['Stake ETH on', '\n', 'Everstake?']],
                        actions: { right_button: 'Confirm' },
                    },
                });
                await devicePrompt.waitForPromptAndClick();
                await expect(devicePrompt.cryptoAmountWithSymbolOf('amount')).toHaveText(
                    `${stakeAmount} ETH`,
                );
                // The fork's base fee decides the fee, so it is read from Suite, not hardcoded.
                const maxFee = await devicePrompt.cryptoAmountWithSymbolOf('fee').innerText();
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Stake' },
                        body: [
                            ['Amount'],
                            device.wrapText(`${stakeAmount} ETH`, { isAmount: true }),
                            ['Maximum fee'],
                            device.wrapText(maxFee, { isAmount: true }),
                        ],
                        actions: { right_button: 'Hold to sign' },
                    },
                });
                await devicePrompt.waitForFinalPromptAndConfirm();
                await devicePrompt.sendButton.click();
            });

            await test.step('The pending toast is replaced by the confirmed one', async () => {
                // The fork mines the stake at once; Suite learns of it on its next poll. A list
                // also fails on a second toast and reports the text of each.
                await expect(async () => {
                    await page.clock.fastForward(stakingSection.watchPeriod);
                    await expect(stakingSection.stakedToastMessage).toHaveTranslation([
                        'TOAST_TX_STAKE_CONFIRMED',
                    ]);
                }, 'Suite should show one stake toast, the confirmed one').toPass({
                    timeout: CONFIRMATION_TIMEOUT,
                });
            });

            await test.step('Stake is executed on chain', async () => {
                // Pending or, when it filled waiting withdrawals, already earning: Everstake's own
                // state at the forked block decides, so the test checks the total.
                await expect
                    .poll(async () => {
                        const { pending, staked } = await readPosition();

                        return pending + staked;
                    }, 'the pool should hold the staked amount for the account')
                    .toBeGreaterThanOrEqual(stakeWei - SHARE_ROUNDING_WEI);
                const { pending, staked } = await readPosition();
                expect(pending + staked).toBeLessThanOrEqual(stakeWei);
            });

            await test.step('Suite shows the position the pool reports', async () => {
                const { pending, staked } = await readPosition();
                // The dashboard hides an empty pending amount but always shows the staked one.
                await stakingSection.expectStakingAmounts({
                    expected: {
                        pending: pending > 0n ? formatEther(pending) : 'hidden',
                        staked: formatEther(staked),
                        rewards: '0',
                        unstaking: 'hidden',
                    },
                    options: {
                        fastForward: stakingSection.watchPeriod,
                        timeout: CONFIRMATION_TIMEOUT,
                    },
                });
            });
        },
    );
});
