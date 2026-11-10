import { Locator, Page, expect } from '@playwright/test';

// eslint-disable-next-line local-rules/no-package-deep-imports -- e2e tests load only this module, not the whole package, in the Playwright runtime
import { debugActions } from '@suite/debug/src/debugSlice';
import { setFlag } from '@suite/flags';
import { suiteSettingsActions } from '@suite/settings';
import type { BackupType } from '@suite-common/suite-types';
import { Model } from '@trezor/trezor-user-env-link';
import { getIndexOrThrow } from '@trezor/utils';

import { step } from '../../common';
import { DeviceFixture } from '../../device';
import { AnalyticsSection } from '../analyticsSection';
import { DevicePrompt } from '../devicePrompt';
import { BackupSection } from './backupSection';
import { FirmwareSection } from './firmwareSection';
import { PinSection } from './pinSection';
import { TutorialSection } from './tutorialSection';
import { SettingsPage } from '../settings/settingsPage';

const thpPairingModalHideTimeout =
    process.env.GITHUB_ACTION || process.env.AGENT_GITHUB_ACTION ? 5_000 : 20_000;

export class OnboardingPage {
    readonly backup: BackupSection;
    readonly firmware: FirmwareSection;
    readonly pin: PinSection;
    readonly tutorial: TutorialSection;

    readonly welcomeBody: Locator;
    readonly databaseUpgradeModalHeading: Locator;
    readonly completeOnboardingButton: Locator;
    readonly setupDeviceButton: Locator;
    readonly deviceCheckCheckboxes: Locator;
    readonly authenticityStartButton: Locator;
    readonly authenticityContinueButton: Locator;
    readonly createBackupButton: Locator;
    readonly recoverWalletButton: Locator;
    readonly startRecoveryButton: Locator;
    readonly continueRecoveryButton: Locator;
    readonly retryRecoveryButton: Locator;
    readonly suiteLoadedIndicator: Locator;
    readonly createWalletButton: Locator;
    readonly selectSeedTypeCheckbox = (backupType: BackupType): Locator =>
        this.page.getByTestId(`@onboarding/select-seed-type-${backupType}`);
    readonly selectSeedTypeOpenButton: Locator;
    readonly selectSeedConfirmButton: Locator;
    readonly finalButton: Locator;
    readonly continueAtYourOwnRiskButton: Locator;
    readonly deviceCompromisedModal: Locator;
    readonly thpPairingModal: Locator;
    readonly pairingInputAtIndex = (index: number) =>
        this.thpPairingModal.locator('input').nth(index);
    readonly walletBackupTypeCard: Locator;

    constructor(
        public page: Page,
        private readonly device: DeviceFixture,
        private readonly devicePrompt: DevicePrompt,
        private readonly analyticsSection: AnalyticsSection,
        private readonly settingsPage: SettingsPage,
    ) {
        this.backup = new BackupSection(page, device, devicePrompt);
        this.firmware = new FirmwareSection(page);
        this.tutorial = new TutorialSection(page);
        this.pin = new PinSection(page);

        this.welcomeBody = this.page.getByTestId('@welcome-layout/body');
        this.databaseUpgradeModalHeading = this.page.getByTestId('@modal/database-upgrade/heading');
        this.completeOnboardingButton = this.page.getByTestId('@onboarding/complete-onboarding');
        this.setupDeviceButton = this.page.getByTestId('@onboarding/device-check/setup-button');
        this.deviceCheckCheckboxes = this.page.locator(
            '[data-testid^="@onboarding/device-check/checkbox/"]',
        );
        this.authenticityStartButton = this.page.getByTestId('@authenticity-check/start-button');
        this.authenticityContinueButton = this.page.getByTestId(
            '@authenticity-check/continue-button',
        );
        this.createBackupButton = this.backup.createBackupButton;
        this.recoverWalletButton = this.page.getByTestId('@onboarding/path-recovery-button');
        this.startRecoveryButton = this.page.getByTestId('@onboarding/recovery/start-button');
        this.continueRecoveryButton = this.page.getByTestId('@onboarding/recovery/continue-button');
        this.retryRecoveryButton = this.page.getByTestId('@onboarding/recovery/retry-button');

        this.suiteLoadedIndicator = this.page.getByTestId('@suite-layout/body');

        this.createWalletButton = this.page.getByTestId('@onboarding/path-create-button');
        this.selectSeedTypeOpenButton = this.page.getByTestId(
            '@onboarding/select-seed-type-open-dialog',
        );
        this.selectSeedConfirmButton = this.page.getByTestId(
            '@onboarding/select-seed-type-confirm',
        );
        this.finalButton = this.page.getByTestId('@onboarding/final-button');
        this.continueAtYourOwnRiskButton = this.page.getByTestId('@continue-to-suite');
        this.deviceCompromisedModal = this.page.getByTestId('@device-compromised');
        this.walletBackupTypeCard = this.page.getByTestId('@onboarding/wallet-backup-type');
        this.thpPairingModal = this.page.getByTestId('@modal/thp-paring');
    }

    @step()
    async verifySuiteIsLoaded() {
        await expect(this.welcomeBody, 'expect Suite to load in under 30s').toBeVisible({
            timeout: 30_000,
        });
    }

    @step()
    async optionallyDismissFwHashCheckError() {
        await this.verifySuiteIsLoaded();
        // dismisses the error modal only if it appears (handle it async in parallel, not necessary to block the rest of the flow)
        // eslint-disable-next-line playwright/no-element-handle
        this.page
            .$('[data-testid="@device-compromised/dismiss-button"]')
            .then(dismissFwHashCheckButton => dismissFwHashCheckButton?.click());
    }

    @step()
    async enterTHPPairingCode() {
        await expect(
            this.thpPairingModal,
            'expected THP pairing modal to be shown before entering the pairing code',
        ).toBeVisible({ timeout: 10_000 });

        const code = await this.device.getTHPPairingCode();

        for (let i = 0; i < code.length; i++) {
            // index is provably valid by loop bound
            await this.pairingInputAtIndex(i).fill(getIndexOrThrow(code, i));
        }

        await expect(
            this.thpPairingModal,
            'expected THP pairing modal to be hidden after entering the pairing code',
        ).toBeHidden({ timeout: thpPairingModalHideTimeout });
        await expect(
            this.devicePrompt.acquireDeviceButton,
            'expected device prompt acquire button to be hidden',
        ).toBeHidden({ timeout: 30_000 });
    }

    @step()
    async pairTHP(returnTo: 'dashboard' | 'onboarding' = 'dashboard') {
        if (this.device.hasTHP) {
            await this.devicePrompt.allowConnectToTrezor();
            await this.enterTHPPairingCode();
            await this.enableAutoconnect(returnTo);
        }
    }

    @step()
    async completeOnboarding() {
        await this.disableNecessaryFirmwareChecks();
        await this.disableDisconnectPrompt();
        await this.optionallyDismissFwHashCheckError();
        await this.analyticsSection.continueButton.click();

        await this.pairTHP();

        await this.passInitializedDeviceCheck();
        await this.page.discoveryShouldFinish();
    }

    // completeOnboarding can return before the first discovery of the device starts. A network
    // enabled while it runs gets discovered by it, so the network settings never offer to activate it.
    @step()
    async waitForFirstDiscovery() {
        await this.page.ensureStoreOnDesktop();
        await expect
            .poll(
                () =>
                    this.page.evaluate(() => {
                        const { device, wallet } = window.store.getState();
                        const { selectedDevice } = device;

                        return {
                            isAuthorized: !!selectedDevice?.state?.staticSessionId,
                            discoveryStatus: wallet.discovery[selectedDevice?.path]?.status,
                        };
                    }),
                {
                    message: 'expected the device to be authorized and its discovery to end',
                    timeout: 30_000,
                },
            )
            .toEqual({
                isAuthorized: true,
                discoveryStatus: expect.stringMatching(/^(complete|failed|cancelled)$/),
            });
    }

    @step()
    async passDeviceCheck() {
        await this.confirmDeviceCheckAndContinue(this.setupDeviceButton);
    }

    @step()
    async passInitializedDeviceCheck() {
        await this.confirmDeviceCheckAndContinue(this.completeOnboardingButton);
    }

    private async confirmDeviceCheckAndContinue(continueButton: Locator) {
        await continueButton.waitFor();
        for (const checkbox of await this.deviceCheckCheckboxes.all()) {
            await checkbox.click();
        }
        await continueButton.click();
    }

    @step()
    async passThroughAnalyticsAndDeviceCheck() {
        await this.analyticsSection.continueButton.click();
        await this.passDeviceCheck();
    }

    @step()
    async enableAutoconnect(returnTo: 'dashboard' | 'onboarding' = 'dashboard') {
        await this.settingsPage.navigateTo('device');
        await this.settingsPage.deviceTab.autoconnectSwitch.click();
        await this.devicePrompt.allowAutoconnect();
        if (returnTo === 'onboarding') {
            await this.settingsPage.returnToOnboarding();
        } else {
            await this.settingsPage.closeSettings();
        }
    }

    @step()
    async completeTransactionOnboarding() {
        // NOTE: this tooltip may cover the underlying UI so it is not clickable
        const hideScamTransactionsTooltipGotItButton = this.page.getByTestId(
            '@hideScamTransactionsTooltip/gotIt',
        );
        const scamTransactionsDropdown = this.page.getByTestId(
            '@wallet/accounts/hide-scam-transactions/dropdown',
        );

        // NOTE: when this is not in the view, it is simply not visible, the test should fail if it should be visible
        if (!(await scamTransactionsDropdown.isVisible())) {
            return;
        }

        await scamTransactionsDropdown.scrollIntoViewIfNeeded();
        if (await hideScamTransactionsTooltipGotItButton.isVisible()) {
            await hideScamTransactionsTooltipGotItButton.click();
        }
    }

    @step()
    async disableFirmwareHashCheck(options?: { skipSuiteLoadedCheck?: boolean }) {
        if (!options?.skipSuiteLoadedCheck) {
            await this.verifySuiteIsLoaded();
        }

        await this.page.ensureStoreOnDesktop();
        await this.page.evaluate(
            actions => actions.forEach(window.store.dispatch),
            [
                {
                    type: suiteSettingsActions.toggleFirmwareHashCheck.type,
                    payload: false,
                },
            ],
        );
    }

    @step()
    async enableDebugMode() {
        await this.page.ensureStoreOnDesktop();
        await this.page.evaluate(action => window.store.dispatch(action), {
            type: debugActions.setShowDebugMenu.type,
            payload: true,
        });
    }

    @step()
    async disableFirmwareRevisionCheck() {
        await this.page.ensureStoreOnDesktop();
        await this.page.evaluate(action => window.store.dispatch(action), {
            type: suiteSettingsActions.toggleFirmwareRevisionCheck.type,
            payload: false,
        });
    }

    @step()
    async disableAuthenticityCheck() {
        await this.page.ensureStoreOnDesktop();
        await this.page.evaluate(action => window.store.dispatch(action), {
            type: suiteSettingsActions.toggleDeviceAuthenticityCheck.type,
            payload: false,
        });
    }

    @step()
    async disableDisconnectPrompt() {
        await this.page.ensureStoreOnDesktop();
        await this.page.evaluate(
            action => window.store.dispatch(action),
            setFlag({ key: 'hasSeenDisconnectTooltip', value: true }),
        );
    }

    @step()
    async disableNecessaryFirmwareChecks(options?: { skipSuiteLoadedCheck?: boolean }) {
        await this.disableFirmwareHashCheck(options);

        // Canary firmware is not officialy released, so it cannot possibly pass FW revision check (unrecognized revision).
        // Tenv T1B1 has correct FW revisions, but mismatched bootloader revisions, so it does not pass FW revision check.
        if (this.device.hasCanaryFirmware || this.device.model === Model.T1B1) {
            await this.disableFirmwareRevisionCheck();
        }

        if (this.device.hasSecureElement) {
            await this.disableAuthenticityCheck();
        }
    }

    @step()
    async passThroughAuthenticityCheck() {
        await this.authenticityStartButton.click();
        await this.devicePrompt.confirmOnDevicePromptIsShown();
        await this.device.expectToContainOnDisplay('to check the authenticity of your');
        await this.device.pressYes();
        await this.authenticityContinueButton.click();
    }

    @step()
    async createWalletWithoutBackupAndPin() {
        await this.createWalletButton.click();
        await expect(this.walletBackupTypeCard).toBeVisible();
        await this.selectSeedConfirmButton.click();

        await this.backup.skipBackup();
        await this.pin.skip();
        await this.finalButton.click();
    }

    @step()
    async selectSeedType(backupType: BackupType) {
        await this.selectSeedTypeOpenButton.click();
        await this.selectSeedTypeCheckbox(backupType).click();
        await this.selectSeedConfirmButton.click();
    }
}
