import fs from 'fs';

import { mnemonic12Fixtures } from '@suite-common/e2e-evolu-client';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import { TestStream } from '@trezor/e2e-utils';

import { AccountLabelId } from '../../../support/enums/accountLabelId';
import { expect, test } from '../../../support/fixtures';
import { createTestAnnotation } from '../../../support/reporters/annotations';

const btcSymbol = asNetworkSymbol('btc');

const { buildExpectedAccount, buildExpectedAddress, buildExpectedOutput, buildExpectedWallet } =
    mnemonic12Fixtures;

const defaultWalletIndex = 0;

const expectedWallet = buildExpectedWallet({ label: 'Evolu write wallet' });
const expectedAccount = buildExpectedAccount({ label: 'Evolu write BTC account' });
const expectedAddress = buildExpectedAddress({
    address: 'bc1qkkr2uvry034tsj4p52za2pg42ug4pxg5qfxyfa',
    label: 'Evolu write BTC address',
});
const expectedOutput = buildExpectedOutput({
    txId: 'aa545d95cf07892e1ae70b40e856b9b476f703e2e20647d0985830fd7b734393',
    outputIndex: '0',
    label: 'Evolu write output',
});

test.describe('Suite Sync - Labelling', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({ wipeEvoluRelay: true });

    test.beforeEach(async ({ onboardingPage, metadataPage, settingsPage }) => {
        await onboardingPage.completeOnboarding();
        await settingsPage.navigateTo('application');
        await settingsPage.toggleDebugModeInSettings();
        await settingsPage.changeNetworks({ enableNetworks: [btcSymbol] });
        await metadataPage.enableSuiteSync();
    });

    test(
        'Create new labels',
        { annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
        async ({ evoluClient, dashboardPage, walletPage, metadataPage }) => {
            await test.step('Change account label', async () => {
                await walletPage.openAccount({ symbol: btcSymbol, type: 'normal', atIndex: 0 });
                await metadataPage.account.changeLabel({
                    accountId: AccountLabelId.BitcoinDefault1,
                    label: expectedAccount.label,
                    confirmSuiteSync: true,
                });
                await expect
                    .soft(
                        walletPage.accountLabel({ symbol: btcSymbol, type: 'normal', atIndex: 0 }),
                    )
                    .toHaveText(expectedAccount.label, { timeout: 30_000 });
            });

            await test.step('Change wallet label', async () => {
                await dashboardPage.openDeviceSwitcher();
                await metadataPage.wallet.changeLabel({
                    index: defaultWalletIndex,
                    label: expectedWallet.label,
                });
                await expect
                    .soft(metadataPage.wallet.walletLabel(defaultWalletIndex))
                    .toHaveText(expectedWallet.label);
                await dashboardPage.deviceSwitchingCloseButton.click();
            });

            await test.step('Change address label', async () => {
                await walletPage.openAccount({ symbol: btcSymbol, type: 'normal', atIndex: 0 });
                await walletPage.receiveButton.click();
                await metadataPage.address.changeLabel({
                    address: expectedAddress.address,
                    label: expectedAddress.label,
                });
                await expect
                    .soft(metadataPage.address.label(expectedAddress.address))
                    .toHaveText(expectedAddress.label);
            });

            await test.step('Change output label', async () => {
                await metadataPage.dismissFeedbackBannerIfVisible();
                await walletPage.openAccount({ symbol: btcSymbol, type: 'normal', atIndex: 0 });
                await metadataPage.output.changeLabel({
                    outputId: expectedOutput.txId,
                    txNumber: Number(expectedOutput.outputIndex),
                    label: expectedOutput.label,
                });
                await expect(
                    metadataPage.output.outputLabel(
                        expectedOutput.txId,
                        Number(expectedOutput.outputIndex),
                    ),
                ).toHaveText(expectedOutput.label);
            });

            await test.step('Verify data are sync to Relay', async () => {
                await evoluClient.init({ ownerSecret: mnemonic12Fixtures.ownerSecret });
                await evoluClient.expectInTable('account', [expectedAccount], { softExpect: true });
                await evoluClient.expectInTable('address', [expectedAddress], { softExpect: true });
                await evoluClient.expectInTable('wallet', [expectedWallet], { softExpect: true });
                await evoluClient.expectInTable('output', [expectedOutput], { softExpect: true });
            });
        },
    );

    test(
        'Import and export BIP329 address and output labels',
        { tag: ['@webOnly'], annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
        async ({ walletPage, metadataPage, page }) => {
            await test.step('Create labels to export', async () => {
                await walletPage.openAccount({ symbol: btcSymbol, type: 'normal', atIndex: 0 });
                await metadataPage.output.changeLabel({
                    outputId: expectedOutput.txId,
                    txNumber: Number(expectedOutput.outputIndex),
                    label: expectedOutput.label,
                    confirmSuiteSync: true,
                });
                await walletPage.receiveButton.click();
                await metadataPage.address.changeLabel({
                    address: expectedAddress.address,
                    label: expectedAddress.label,
                });
            });

            const downloadPath = await test.step('Export and verify BIP329 records', async () => {
                await walletPage.openAccount({ symbol: btcSymbol, type: 'normal', atIndex: 0 });
                await walletPage.accountDetailsTabButton.click();
                const downloadPromise = page.waitForEvent('download');
                await metadataPage.exportBip329LabelsButton.click();
                const download = await downloadPromise;

                expect(download.suggestedFilename()).toMatch(/_export_bip329\.jsonl$/);
                const filePath = await download.path();
                const records = fs
                    .readFileSync(filePath, 'utf8')
                    .trim()
                    .split('\n')
                    .map(line => JSON.parse(line));

                expect(records).toEqual([
                    {
                        type: 'output',
                        ref: `${expectedOutput.txId}:${expectedOutput.outputIndex}`,
                        label: expectedOutput.label,
                        spendable: true,
                    },
                    {
                        type: 'addr',
                        ref: expectedAddress.address,
                        label: expectedAddress.label,
                    },
                ]);

                return filePath;
            });

            await test.step('Replace the exported labels', async () => {
                await metadataPage.dismissFeedbackBannerIfVisible();
                await walletPage.receiveButton.click();
                await metadataPage.address.changeLabel({
                    address: expectedAddress.address,
                    label: 'Changed address label',
                });
                await expect(metadataPage.address.label(expectedAddress.address)).toHaveText(
                    'Changed address label',
                );
                await metadataPage.dismissFeedbackBannerIfVisible();
                await walletPage.openAccount({ symbol: btcSymbol, type: 'normal', atIndex: 0 });
                await metadataPage.output.changeLabel({
                    outputId: expectedOutput.txId,
                    txNumber: Number(expectedOutput.outputIndex),
                    label: 'Changed output label',
                });
                await expect(
                    metadataPage.output.outputLabel(
                        expectedOutput.txId,
                        Number(expectedOutput.outputIndex),
                    ),
                ).toHaveText('Changed output label');
            });

            await test.step('Import the exported file and restore its labels', async () => {
                await walletPage.accountDetailsTabButton.click();
                await metadataPage.importBip329LabelsInput.setInputFiles(downloadPath);
                await walletPage.openAccount({ symbol: btcSymbol, type: 'normal', atIndex: 0 });
                await expect(
                    metadataPage.output.outputLabel(
                        expectedOutput.txId,
                        Number(expectedOutput.outputIndex),
                    ),
                ).toHaveText(expectedOutput.label);
                await walletPage.receiveButton.click();
                await expect(metadataPage.address.label(expectedAddress.address)).toHaveText(
                    expectedAddress.label,
                );
            });
        },
    );

    test(
        'Export account and output labels',
        { tag: ['@webOnly'], annotation: createTestAnnotation({ stream: TestStream.Wallet }) },
        async ({ walletPage, metadataPage, page }) => {
            await test.step('Create labels to export', async () => {
                await walletPage.openAccount({ symbol: btcSymbol, type: 'normal', atIndex: 0 });
                await metadataPage.account.changeLabel({
                    accountId: AccountLabelId.BitcoinDefault1,
                    label: expectedAccount.label,
                    confirmSuiteSync: true,
                });
                await metadataPage.output.changeLabel({
                    outputId: expectedOutput.txId,
                    txNumber: Number(expectedOutput.outputIndex),
                    label: expectedOutput.label,
                });
            });

            await test.step('Export and verify labels', async () => {
                const downloadPromise = page.waitForEvent('download');
                await walletPage.exportTransactions('csv');
                const download = await downloadPromise;

                expect(download.suggestedFilename()).toMatch(
                    new RegExp(
                        `^${expectedAccount.label.replaceAll(' ', '_')}_\\d{8}T\\d{6}\\.csv$`,
                    ),
                );

                const downloadPath = await download.path();
                const exportedTransactions = fs.readFileSync(downloadPath, 'utf8');
                const [header, ...rows] = exportedTransactions
                    .split('\n')
                    .map(row => row.split(','));
                const transactionIdColumnIndex = header?.indexOf('Transaction ID') ?? -1;
                const labelColumnIndex = header?.indexOf('Label') ?? -1;
                const exportedOutputLabels = rows
                    .filter(row => row[transactionIdColumnIndex] === expectedOutput.txId)
                    .map(row => row[labelColumnIndex])
                    .filter(label => label !== '');

                expect(exportedOutputLabels).toEqual([expectedOutput.label]);
            });
        },
    );
});
