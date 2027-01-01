import { Locator, Page } from '@playwright/test';

import { step } from '../common';
import { DevicePrompt } from './devicePrompt';
import { DeviceFixture } from '../device';
import { expect } from '../testExtends/customMatchers';

export class ReferAFriendPage {
    readonly menuButton: Locator;
    readonly content: Locator;
    readonly joinButton: Locator;
    readonly linkCard: Locator;
    readonly link: Locator;
    readonly copyLinkButton: Locator;
    readonly voucherCopyButton = (voucherNumber: number): Locator =>
        this.page.getByTestId(`@referral/voucher/${voucherNumber}/copy`);
    readonly faqToggle: Locator;
    readonly faqItemToggle = (id: string): Locator =>
        this.page.getByTestId(`@referral/faq-item/${id}`);
    readonly leaveButton: Locator;
    readonly leaveModal: Locator;
    readonly leaveModalConfirmButton: Locator;

    constructor(
        private readonly page: Page,
        private readonly device: DeviceFixture,
        private readonly devicePrompt: DevicePrompt,
    ) {
        this.menuButton = page.getByTestId('@suite/menu/suite-refer-a-friend');
        this.content = page.getByTestId('@referral/page');
        this.joinButton = page.getByTestId('@referral/join');
        this.linkCard = page.getByTestId('@referral/link-card');
        this.link = page.getByTestId('@referral/link');
        this.copyLinkButton = page.getByTestId('@referral/copy-link');
        this.faqToggle = page.getByTestId('@referral/faq/toggle');
        this.leaveButton = page.getByTestId('@referral/leave');
        this.leaveModal = page.getByTestId('@referral/leave-modal');
        this.leaveModalConfirmButton = page.getByTestId('@referral/leave-modal/confirm');
    }

    @step()
    async navigateTo() {
        await this.menuButton.click();
        await expect(this.content).toBeVisible();
    }

    @step()
    async join() {
        await this.joinButton.click();
        await this.devicePrompt.confirmOnDevicePromptIsShown();
        await this.device.expectToContainOnDisplay('Join Refer a Friend?');
        await this.device.pressYes();
    }

    @step()
    async rejectJoinOnDevice() {
        await this.joinButton.click();
        await this.devicePrompt.confirmOnDevicePromptIsShown();
        await this.device.expectToContainOnDisplay('Join Refer a Friend?');
        await this.device.pressNo();
        await this.devicePrompt.confirmOnDevicePromptIsHidden();
    }

    @step()
    async leave() {
        await this.faqToggle.click();
        await this.faqItemToggle('leave').click();
        await this.leaveButton.click();
        await this.leaveModalConfirmButton.click();
        await expect(this.leaveModal).toBeHidden();
    }
}
