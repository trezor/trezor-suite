import { type Locator, type Page } from '@playwright/test';

import { step } from '../common';
import { expect } from '../testExtends/customMatchers';

export class SidebarBannersSection {
    readonly updateNotificationBanner: Locator;
    readonly updateNotificationBannerHeading: Locator;
    readonly closeUpdateNotificationButton: Locator;
    readonly legacyNotification: Locator;
    readonly closeLegacyNotificationButton: Locator;
    readonly suiteSyncNotification: Locator;
    readonly closeSuiteSyncNotificationButton: Locator;

    constructor(private readonly page: Page) {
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
        this.suiteSyncNotification = this.page.getByTestId('@notification/feedback-banner');
        this.closeSuiteSyncNotificationButton = this.page.getByTestId(
            '@notification/feedback-banner/close-button',
        );
    }

    @step()
    async closeLegacyNotification() {
        await this.closeBanner(this.legacyNotification, this.closeLegacyNotificationButton);
    }

    @step()
    async closeSuiteSyncNotification() {
        await this.closeBanner(this.suiteSyncNotification, this.closeSuiteSyncNotificationButton);
    }

    private async closeBanner(banner: Locator, closeButton: Locator) {
        await expect(banner.or(this.updateNotificationBanner)).toBeVisible();
        if (await this.updateNotificationBanner.isVisible()) {
            await this.closeUpdateNotificationButton.click();
        }
        await closeButton.click();
    }
}
