import { formatEther } from 'viem';

import { TestCategory, TestPriority, TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, localizeNumber } from '@trezor/utils';

import { calculatePercentageOfBalance, toCompactAmountWithSymbol } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { ETH_MOCKED_ACCOUNT } from '../../support/mocks/eth-endpoints';
import { createTestAnnotation } from '../../support/reporters/annotations';

const ethSymbol = asNetworkSymbol('eth');
const availableEthBalance = formatEther(BigInt(ETH_MOCKED_ACCOUNT.balance));
const WITHDRAWAL_BUFFER = 0.005;

test.describe('ETH staking form', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        },
    });

    test.beforeEach(
        async ({
            onboardingPage,
            settingsPage,
            blockbookMock,
            earnStakingApiMock: _earnStakingApiMock,
        }) => {
            await onboardingPage.completeOnboarding();
            await settingsPage.navigateTo('coins');
            await blockbookMock.start('eth');
            blockbookMock.updateCurrentFiatRate(0.5);

            await settingsPage.changeNetworks({
                enableNetworks: [
                    { symbol: ethSymbol, backend: { type: 'blockbook', url: blockbookMock.url } },
                ],
            });
        },
    );

    test(
        'Staking form % inputs and limits',
        {
            annotation: createTestAnnotation({
                testCase: 'Verifies that a user can use staking form functions.',
                category: TestCategory.ETH,
                priority: TestPriority.Medium,
                stream: TestStream.Earn,
            }),
        },
        async ({ page, walletPage, stakingSection }) => {
            await test.step('Identify possible staking balance', async () => {
                await walletPage.openAccount({ symbol: ethSymbol, type: 'normal', atIndex: 0 });
                await expect(walletPage.accountAssetBalance(ethSymbol)).toHaveText(
                    toCompactAmountWithSymbol(`${availableEthBalance} ETH`),
                );
                await stakingSection.openStakingPosition({ symbol: ethSymbol });
                await stakingSection.stakeButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKING_IN_A_NUTSHELL');
                await stakingSection.continueButton.click();
                await expect(page.modalHeader).toHaveTranslation('TR_EARN_STAKE_TOKEN', {
                    values: { symbol: 'ETH' },
                });
                await stakingSection.everstakeAcknowledgeCheckbox.click();
                await stakingSection.confirmButton.click();
            });

            await test.step('Check limits for staking', async () => {
                await test.step('Below minimum', async () => {
                    await stakingSection.cryptoInput.fill('0.00000001');

                    await expect
                        .soft(stakingSection.cryptoInputBottomText)
                        .toHaveTranslation('TR_BUY_VALIDATION_ERROR_MINIMUM_CRYPTO', {
                            values: { minimum: '0.01 ETH' },
                            timeout: 15_000,
                        });
                });

                await test.step('Too many decimal digits', async () => {
                    await stakingSection.cryptoInput.fill('0.0000000000000000001');
                    await expect
                        .soft(stakingSection.cryptoInputBottomText)
                        .toHaveTranslation('AMOUNT_IS_NOT_IN_RANGE_DECIMALS', {
                            values: { decimals: '18' },
                            timeout: 15_000,
                        });
                });

                await test.step('Not enough funds', async () => {
                    await stakingSection.cryptoInput.fill('4000');
                    await expect
                        .soft(stakingSection.cryptoInputBottomText)
                        .toHaveTranslation('AMOUNT_IS_NOT_ENOUGH', {
                            timeout: 15_000,
                        });
                });

                await test.step('Clear input and set minimum', async () => {
                    await stakingSection.cryptoInput.clear();
                    await expect
                        .soft(stakingSection.cryptoInputBottomText)
                        .toHaveTranslation('AMOUNT_IS_NOT_SET', {
                            timeout: 15_000,
                        });

                    await stakingSection.cryptoInput.fill('0.1');
                    await expect
                        .soft(stakingSection.cryptoInputBottomText)
                        .toBeHidden({ timeout: 15_000 });
                });
            });

            await test.step('Try all % inputs for Eth staking', async () => {
                for (const percentage of [10, 25, 50]) {
                    await test.step(`${percentage}% of ETH balance`, async () => {
                        await stakingSection.cryptoInputFractionButtons
                            .getByRole('button', { name: percentage + '%' })
                            .click();
                        const expectedValue = calculatePercentageOfBalance({
                            percentage,
                            balance: availableEthBalance,
                            symbol: ethSymbol,
                        });
                        await expect.soft(stakingSection.cryptoInput).toHaveValue(expectedValue);
                    });
                }

                await test.step('Max of ETH balance', async () => {
                    await stakingSection.cryptoInputFractionButtons
                        .getByRole('button', { name: 'Max' })
                        .click();
                    await expect
                        .soft(stakingSection.withdrawalWarning)
                        .toHaveTranslation('TR_STAKE_LEFT_AMOUNT_FOR_WITHDRAWAL', {
                            values: { amount: '0.005', networkDisplaySymbol: 'ETH' },
                        });
                    const expectedMax = new BigNumber(availableEthBalance).minus(WITHDRAWAL_BUFFER);
                    const formattedExpectedMax = localizeNumber(expectedMax);
                    await expect.soft(stakingSection.cryptoInput).toHaveValue(formattedExpectedMax);
                });
            });

            await test.step('Switch to Fiat and back', async () => {
                const cryptoValue = 500;
                const ratioToFiat = 0.5; // Mocked ratio for testing
                const fiatValue = cryptoValue * ratioToFiat;
                await stakingSection.cryptoInput.fill(cryptoValue.toString());
                await stakingSection.switchInputs.click();
                await expect.soft(stakingSection.fiatInput).toHaveValue(fiatValue.toString());
                await expect.soft(stakingSection.fiatTicker).toHaveText('USD');
                await stakingSection.switchInputs.click();
                await expect.soft(stakingSection.cryptoInput).toHaveValue(cryptoValue.toString());
                await expect.soft(stakingSection.cryptoTicker).toHaveText('ETH');
            });
        },
    );
});
