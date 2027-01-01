import { TestCategory, TestPriority, TestStream, createTestAnnotation } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { buildTrxFrozenAccountState, trxToSun } from '../../fixtures/staking/trx-staking-accounts';
import { expect, test } from '../../support/fixtures';
import { BlockbookMock } from '../../support/mocks/blockBookMock';

const ethSymbol = asNetworkSymbol('eth');
const solSymbol = asNetworkSymbol('sol');
const adaSymbol = asNetworkSymbol('ada');
const trxSymbol = asNetworkSymbol('trx');

const TRX_STAKE_AMOUNT = '100';
const FREEZE_TXID = '0e47dc1def1a4c96e23e298ca2af8a1d6ab58747b6c830505d2d0a9505c832b0';
// At a dollar per coin: the Ethereum fixture holds 3,234 ETH staked with 300 ETH pending, the Tron
// account 100 TRX frozen.
const EXPECTED_TOTAL_BALANCE = /\$\s?3,634\s?\.00/;

test.describe('Staking - Earn dashboard', { tag: ['@T3W1', '@T3T1', '@webOnly'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'access juice claim special truth ugly swarm rabbit hair man error bar',
        },
    });

    // One Blockbook mock serves one network: the fixture's serves Ethereum, this one Tron.
    let tronMock: BlockbookMock;

    test.beforeEach(
        async ({
            onboardingPage,
            settingsPage,
            blockbookMock,
            earnStakingApiMock: _earnStakingApiMock,
        }) => {
            await onboardingPage.completeOnboarding();

            await test.step('Enable Ethereum with a staked account and Tron with a frozen one', async () => {
                await blockbookMock.start('eth');
                blockbookMock.updateCurrentFiatRate(1);

                tronMock = new BlockbookMock();
                await tronMock.start('trx');
                tronMock.updateAccountState(
                    buildTrxFrozenAccountState({
                        stakeAmount: TRX_STAKE_AMOUNT,
                        stakeAmountSun: trxToSun(TRX_STAKE_AMOUNT),
                        freezeTxid: FREEZE_TXID,
                    }),
                );
                tronMock.updateCurrentFiatRate(1);

                await settingsPage.changeNetworks({
                    enableNetworks: [
                        {
                            symbol: ethSymbol,
                            backend: { type: 'blockbook', url: blockbookMock.url },
                        },
                        { symbol: trxSymbol, backend: { type: 'blockbook', url: tronMock.url } },
                    ],
                });
            });
        },
    );

    test.afterEach(() => {
        tronMock.stop();
    });

    test(
        'User sees every staking opportunity on the Earn dashboard',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verifies that the Earn dashboard lists one row per staking network with its rate, offers to enable the supported networks without an account, opens the staking of an account from its row, and totals the stakes.',
                category: TestCategory.Staking,
                priority: TestPriority.High,
                stream: TestStream.Earn,
            }),
        },
        async ({ yieldSection, earnStakingDashboardSection, stakingSection }) => {
            await test.step('Open the Earn dashboard', async () => {
                await yieldSection.earnMenuButton.click();
            });

            await test.step('The networks with an account show their rate', async () => {
                for (const symbol of [ethSymbol, trxSymbol]) {
                    const row = earnStakingDashboardSection.opportunityRow(symbol);

                    await expect(earnStakingDashboardSection.rateOf(row)).toBeVisible();
                    await expect(earnStakingDashboardSection.activateButtonOf(row)).toBeHidden();
                }
            });

            await test.step('The networks without an account can be enabled', async () => {
                const solana = earnStakingDashboardSection.opportunityRow(solSymbol);
                await earnStakingDashboardSection.rateOf(solana).hover();
                await expect(
                    earnStakingDashboardSection.rateBreakdownDescription,
                ).toHaveTranslation('TR_EARN_STAKING_APY_DESCRIPTION');

                for (const [symbol, networkName] of [
                    [solSymbol, 'Solana'],
                    [adaSymbol, 'Cardano'],
                ] as const) {
                    const row = earnStakingDashboardSection.opportunityRow(symbol);

                    await expect(
                        earnStakingDashboardSection.activateButtonOf(row),
                    ).toHaveTranslation('TR_EARN_STAKING_DASHBOARD_ACTIVATE', {
                        values: { networkName },
                    });
                }
            });

            await test.step('The header totals the stakes', async () => {
                await expect(earnStakingDashboardSection.totalBalance).toHaveText(
                    EXPECTED_TOTAL_BALANCE,
                );
            });

            await test.step('A row opens the staking of the only account of its network', async () => {
                await earnStakingDashboardSection.opportunityRow(ethSymbol).click();
                await expect(stakingSection.stakingPositionContent).toBeVisible();
            });
        },
    );
});
