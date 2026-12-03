import { Locator, Page } from '@playwright/test';

import type { NetworkSymbol } from '@suite-common/wallet-config';

import { step } from '../common';
import { DevicePrompt } from './devicePrompt';
import { DeviceFixture } from '../device';
import { expect } from '../testExtends/customMatchers';

export type graphRangeOptions = 'day' | 'week' | 'month' | 'year' | 'all';

export class DashboardPage {
    readonly suiteLayout: Locator;
    readonly dashboardMenuButton: Locator;
    readonly dashboardHeader: Locator;
    readonly assetHome: Locator;
    readonly assetHomeTable: Locator;
    readonly assetHomeRow = (symbol: NetworkSymbol): Locator =>
        this.page.getByTestId(`@dashboard/home-asset-item/${symbol}/coin`);
    readonly graph: Locator;
    readonly transactionsGraphChart: Locator;
    readonly graphRangeSelector = (range: graphRangeOptions) =>
        this.page.getByTestId(`@graph/range-selector/${range}`);
    readonly deviceSwitchingOpenButton: Locator;
    readonly deviceSwitchingCloseButton: Locator;
    readonly modal: Locator;
    readonly deviceSwitcherModal: Locator;
    //TODO: Refactor to wallet page object
    readonly walletAtIndex = (index: number) =>
        this.page.getByTestId(`@switch-device/wallet-on-index/${index}`);
    readonly walletAtIndexEjectButton = (index: number) =>
        this.page.getByTestId(`@switch-device/wallet-on-index/${index}/eject-button`);
    readonly walletAtIndexFiatAmount = (index: number) =>
        this.page.getByTestId(`@switch-device/wallet-on-index/${index}/fiat-amount`);
    readonly confirmDeviceEjectButton: Locator;
    readonly addStandardWalletButton: Locator;
    readonly addHiddenWalletButton: Locator;
    readonly addNewHiddenWalletButton: Locator;
    readonly addExistingHiddenWalletButton: Locator;
    readonly hideBalanceButton: Locator;
    readonly customBackendButton: Locator;
    readonly portfolioFiatAmount: Locator;
    readonly deviceStatus: Locator;
    readonly deviceStatusOnSwitchDevice: Locator;
    readonly solveIssuesButton: Locator;
    readonly passphraseDuplicateHeader: Locator;
    readonly passphraseDuplicateDesc: Locator;
    readonly passphraseMismatchHeader: Locator;
    readonly passphraseMismatchDesc: Locator;
    readonly passphraseInput: Locator;
    readonly passphraseSubmitButton: Locator;
    readonly passphraseShowButton: Locator;
    readonly enterPassphraseOnDeviceButton: Locator;
    readonly passphraseMismatchStartOverButton: Locator;
    readonly openUnusedWalletButton1: Locator;
    readonly openUnusedWalletButton2: Locator;
    readonly loading: Locator;
    readonly notificationNoBackupButton: Locator;
    readonly updateNotificationBanner: Locator;
    readonly updateNotificationBannerHeading: Locator;
    readonly closeUpdateNotificationButton: Locator;
    readonly legacyNotification: Locator;
    readonly closeLegacyNotificationButton: Locator;
    readonly buyButton = (networkSymbol: NetworkSymbol): Locator =>
        this.page.getByTestId(`@dashboard/asset/${networkSymbol}/buy-button`);
    readonly stakeButton = (networkSymbol: NetworkSymbol): Locator =>
        this.page.getByTestId(`@dashboard/asset/${networkSymbol}/stake-button`);
    readonly walletReady: Locator;
    readonly discoveryEmptyHeader: Locator;
    readonly discoveryEmptyDesc: Locator;
    readonly discoveryEmptyPrimaryButton: Locator;

    readonly discoveryFailed: Locator;
    readonly discoveryFailedHeader: Locator;
    readonly discoveryFailedDesc: Locator;

    constructor(
        private readonly page: Page,
        private readonly device: DeviceFixture,
        private readonly devicePrompt: DevicePrompt,
    ) {
        this.suiteLayout = this.page.getByTestId('@suite-layout/body');
        this.dashboardMenuButton = this.page.getByTestId('@suite/menu/suite-index');
        this.dashboardHeader = this.page.getByRole('heading', { name: 'Dashboard' });
        this.assetHome = this.page.getByTestId('@dashboard/home-asset');
        this.assetHomeTable = this.page.getByTestId('@dashboard/home-asset-table');
        this.graph = this.page.getByTestId('@dashboard/graph');
        this.transactionsGraphChart = this.page.getByTestId('@graph/transactions/chart');
        this.deviceSwitchingOpenButton = this.page.getByTestId('@menu/switch-device');
        this.deviceSwitchingCloseButton = this.page.getByTestId('@modal/backdrop').first();
        this.modal = this.page.modal;
        this.deviceSwitcherModal = this.page.getByTestId('@modal/switch-device');
        this.confirmDeviceEjectButton = this.page.getByTestId('@switch-device/eject');
        this.addStandardWalletButton = this.page.getByTestId('@switch-device/add-wallet-button');
        this.addHiddenWalletButton = this.page.getByTestId(
            '@switch-device/add-hidden-wallet-button',
        );
        this.addNewHiddenWalletButton = this.page.getByTestId(
            '@switch-device/add-new-hidden-wallet-button',
        );
        this.addExistingHiddenWalletButton = this.page.getByTestId(
            '@switch-device/add-existing-hidden-wallet-button',
        );
        this.hideBalanceButton = this.page.getByTestId('@quickActions/hideBalances');
        this.customBackendButton = this.page.getByTestId('@quickActions/customBackend');
        this.portfolioFiatAmount = this.page.getByTestId('@dashboard/portfolio/fiat-amount');
        this.deviceStatus = this.page.locator("[data-testid-alt='@deviceStatus']");
        this.deviceStatusOnSwitchDevice = this.page
            .getByTestId('@menu/switch-device')
            .locator("[data-testid-alt='@deviceStatus']");
        this.passphraseDuplicateHeader = this.page.getByTestId('@passphrase-duplicate-header');
        this.passphraseDuplicateDesc = this.page.getByTestId('@passphrase-duplicate-description');
        this.passphraseMismatchHeader = this.page.getByTestId('@passphrase-mismatch-header');
        this.passphraseMismatchDesc = this.page.getByTestId('@passphrase-mismatch-description');
        this.solveIssuesButton = this.page.getByTestId('@switch-device/solve-issue-button');
        this.passphraseInput = this.page.getByTestId('@passphrase/input');
        this.passphraseSubmitButton = this.page.getByTestId('@passphrase/hidden/submit-button');
        this.passphraseShowButton = this.page.getByTestId('@passphrase/show-toggle');
        this.enterPassphraseOnDeviceButton = this.page.getByTestId(
            '@passphrase/enter-on-device-button',
        );
        this.passphraseMismatchStartOverButton = this.page.getByTestId(
            '@passphrase-mismatch/start-over',
        );
        this.openUnusedWalletButton1 = this.page.getByTestId(
            '@passphrase-confirmation/step1-open-unused-wallet-button',
        );
        this.openUnusedWalletButton2 = this.page.getByTestId(
            '@passphrase-confirmation/step2-button',
        );
        this.loading = this.page.getByTestId('@dashboard/loading');
        this.notificationNoBackupButton = this.page.getByTestId('@notification/no-backup/button');
        this.updateNotificationBanner = this.page.getByTestId(
            '@notification/update-notification-banner',
        );
        this.updateNotificationBannerHeading = this.updateNotificationBanner.getByRole('heading');
        this.closeUpdateNotificationButton = this.page.getByTestId(
            '@notification/update-notification-banner/close-button',
        );
        this.legacyNotification = this.page.getByTestId('@notification/legacy-labeling-upgrade');
        this.closeLegacyNotificationButton = this.page.getByTestId(
            '@notification/legacy-labeling-upgrade/close-button',
        );
        this.walletReady = this.page.getByTestId('@dashboard/wallet-ready');
        this.discoveryEmptyHeader = this.page.getByTestId('@exception/discovery-empty/header');
        this.discoveryEmptyDesc = this.page.getByTestId('@exception/discovery-empty/description');
        this.discoveryEmptyPrimaryButton = this.page.getByTestId(
            '@exception/discovery-empty/brand-button',
        );
        this.discoveryFailed = this.page.getByTestId('@exception/discovery-failed');
        this.discoveryFailedHeader = this.page.getByTestId('@exception/discovery-failed/header');
        this.discoveryFailedDesc = this.page.getByTestId('@exception/discovery-failed/description');
    }

    @step()
    async navigateTo() {
        await this.dashboardMenuButton.click();
        await expect(this.dashboardHeader).toBeVisible();
    }

    @step()
    async closeLegacyNotification() {
        await expect(this.legacyNotification.or(this.updateNotificationBanner)).toBeVisible();
        if (await this.updateNotificationBanner.isVisible()) {
            await this.closeUpdateNotificationButton.click();
        }
        await this.closeLegacyNotificationButton.click();
    }

    @step()
    async openDeviceSwitcher() {
        await this.deviceSwitchingOpenButton.click();
        await expect(this.deviceSwitcherModal).toBeVisible();
    }

    @step()
    async ejectWallet(walletIndex: number = 0) {
        const ejectedWallet = await this.walletAtIndex(walletIndex).elementHandle();
        await this.walletAtIndex(walletIndex).hover();
        await this.walletAtIndexEjectButton(walletIndex).click();
        await this.confirmDeviceEjectButton.click();
        await ejectedWallet?.waitForElementState('hidden');
    }

    @step()
    async addStandardWallet() {
        await this.addStandardWalletButton.click();
        await this.modal.waitFor({ state: 'detached' });
        await this.page.discoveryShouldFinish();
    }

    @step({ hideParams: true })
    async addHiddenWallet(
        passphrase: string,
        options?: { skipDiscovery?: boolean; entry?: 'device' | 'suite' },
    ) {
        await this.addHiddenWalletButton.click();
        await this.addExistingHiddenWalletButton.click();

        if (options?.entry === 'suite') {
            await this.submitPassphraseInSuite(passphrase, options.skipDiscovery);
        } else {
            await this.submitPassphraseOnDevice(passphrase, options?.skipDiscovery);
        }
    }

    @step({ hideParams: true })
    private async submitPassphraseOnDevice(passphrase: string, skipDiscovery?: boolean) {
        await this.enterPassphraseOnDeviceButton.click();
        await expect(this.passphraseInput).toBeHidden();

        await this.devicePrompt.confirmOnDevicePromptIsShown();
        await this.device.enterPassphrase(passphrase);

        if (skipDiscovery) {
            return;
        }

        await this.page.discoveryShouldFinish();
    }

    @step()
    private async submitPassphraseInSuite(passphrase: string, skipDiscovery?: boolean) {
        await this.passphraseInput.fill(passphrase);
        await this.passphraseSubmitButton.click();
        await expect(this.passphraseInput).toBeHidden();

        await this.devicePrompt.confirmOnDevicePromptIsShown();
        await this.device.expectToContainOnDisplay('The next screen shows your passphrase.');
        await this.device.pressYes();

        await this.devicePrompt.confirmOnDevicePromptIsShown();
        await this.device.expectPassphraseOnDisplay(passphrase);

        if (skipDiscovery) {
            await this.device.pressYes();

            return;
        }

        // Sometimes the pressYes action takes 5,5s and suite in meantime can finish discovery
        // This would cause failure of the test even tho the flow continued correctly
        // Solution is to fire both Promises asynchronously and wait for both to finish
        await Promise.all([this.device.pressYes(), this.page.discoveryShouldFinish()]);
    }

    @step()
    async addUnusedHiddenWallet(
        passphrase: string,
        options?: { suiteSync?: 'enable' | 'decline' },
    ) {
        await this.addHiddenWalletButton.click();
        await this.addNewHiddenWalletButton.click();
        await this.openUnusedWalletButton2.click();
        await this.passphraseInput.fill(passphrase);
        await this.passphraseSubmitButton.click();
        await expect(this.passphraseInput).toBeHidden();

        await this.devicePrompt.confirmPassphraseOnDevice(passphrase);

        await this.passphraseInput.fill(passphrase);
        // Give Connect time to emit REQUEST_PASSPHRASE before we submit
        // submitting in the ~100ms gap before it drops the response and the device prompt never shows.
        await this.page.waitForTimeout(2_000);
        await this.passphraseSubmitButton.click();

        await this.devicePrompt.confirmPassphraseOnDevice(passphrase);

        // Prompt first: an earlier debuglink display read can drop the ButtonRequest
        if (options?.suiteSync === 'enable') {
            await this.devicePrompt.confirmOnDevicePromptIsShown();
            await this.device.expectToContainOnDisplay('to use Suite Sync with this Trezor?', {
                shouldRunOnCanary: true,
            });
            await this.device.pressYes();
            // wait before closing the modal to prevent "Trezor Sync key retrieval failed" error
            await this.page.waitForTimeout(2000);
        } else if (options?.suiteSync === 'decline') {
            await this.devicePrompt.confirmOnDevicePromptIsShown();
            await this.device.expectToContainOnDisplay('to use Suite Sync with this Trezor?', {
                shouldRunOnCanary: true,
            });
            await this.device.pressNo();
        }

        await expect(
            this.devicePrompt.confirmOnDevicePrompt,
            'expected Device Prompt to be hidden. pressYes may failed.',
        ).toBeHidden();
    }

    @step()
    async openDevice(index: number) {
        await this.page.getByTestId(`@switch-device/wallet-on-index/${index}`).click();
    }

    @step()
    async verifyDiscoveryEmpty() {
        await expect(this.discoveryEmptyHeader).toHaveTranslation('TR_YOUR_WALLET_IS_READY_WHAT');
        await expect(this.discoveryEmptyDesc).toHaveTranslation(
            'TR_DASHBOARD_ACTIVATE_ASSETS_DESC',
        );
        await expect(this.discoveryEmptyPrimaryButton).toHaveTranslation(
            'TR_DASHBOARD_GET_STARTED',
        );
    }

    @step()
    async verifyDiscoveryFailed() {
        await expect(this.discoveryFailed).toBeVisible();
        await expect(this.discoveryFailedHeader).toHaveTranslation('TR_DASHBOARD_DISCOVERY_ERROR');
        await expect(this.discoveryFailedDesc).toContainTranslation(
            'TR_DASHBOARD_DISCOVERY_ERROR_PARTIAL_DESC',
            { values: { details: 'Device not found' } },
        );
    }
}
