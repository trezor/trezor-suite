import { Locator, Page, expect } from '@playwright/test';

import type { DashboardBannerType } from '@trezor/suite';

import { getPromoBannerJsonContent } from '../../../fixtures/promoBannerFixture';
import { getReferAFriendEnabledJsonContent } from '../../../fixtures/referAFriendFixture';
import { step } from '../../common';

export class DebugTab {
    readonly suiteSyncUrlInput: Locator;
    readonly suiteSyncUrlSaveButton: Locator;
    readonly modal: Locator;
    readonly modalCloseButton: Locator;
    readonly messageManagerButton: Locator;
    readonly addNewMessageButton: Locator;
    readonly jsonEditor: Locator;
    readonly addMessageButton: Locator;
    readonly quotaManagerUrlInput: Locator;
    readonly quotaManagerUrlSaveButton: Locator;
    readonly quotaManagerEnforceCheckbox: Locator;
    readonly suiteSyncDebugToggle: Locator;
    readonly messageSystemLocalButton: Locator;
    readonly referAFriendApiUrlInput: Locator;
    readonly referAFriendApiUrlSaveButton: Locator;

    constructor(private readonly page: Page) {
        this.suiteSyncUrlInput = page.getByTestId('@settings/debug/suite-sync/relay-url-input');
        this.suiteSyncUrlSaveButton = page.getByTestId('@settings/debug/suite-sync/save-button');
        this.modal = page.modal;
        this.modalCloseButton = page.modalCloseButton;
        this.messageManagerButton = page.getByTestId(
            '@settings/debug/message-system/message-manager-button',
        );
        this.addNewMessageButton = page.getByTestId(
            '@settings/debug/message-system/add-new-message-button',
        );
        this.jsonEditor = page.getByTestId('@settings/debug/message-system/json-editor-textarea');
        this.addMessageButton = page.getByTestId(
            '@settings/debug/message-system/json-editor-add-message-button',
        );
        this.quotaManagerUrlInput = page.getByTestId('@settings/debug/quota-manager-url-input');
        this.quotaManagerUrlSaveButton = page.getByTestId(
            '@settings/debug/quota-manager-url-save-button',
        );
        this.quotaManagerEnforceCheckbox = page.getByTestId(
            '@settings/debug/quota-manager-enforce-for-custom-relay-checkbox',
        );
        this.suiteSyncDebugToggle = page.getByTestId('@settings/debug/suite-sync/debug-toggle');
        this.messageSystemLocalButton = page.getByTestId('@select-bar/local');
        this.referAFriendApiUrlInput = page.getByTestId(
            '@settings/debug/refer-a-friend/api-url-input',
        );
        this.referAFriendApiUrlSaveButton = page.getByTestId(
            '@settings/debug/refer-a-friend/api-url-save-button',
        );
    }

    @step()
    async setReferAFriendApiUrl(url: string) {
        await this.referAFriendApiUrlInput.fill(url);
        await this.referAFriendApiUrlSaveButton.click();
    }

    @step()
    async addBanner(bannerType: DashboardBannerType) {
        const messageId = crypto.randomUUID();
        await this.addMessage(messageId, getPromoBannerJsonContent(messageId, bannerType));
    }

    @step()
    async enableReferAFriend() {
        const messageId = crypto.randomUUID();
        await this.addMessage(messageId, getReferAFriendEnabledJsonContent(messageId));
    }

    private async addMessage(messageId: string, jsonContent: string) {
        await this.messageManagerButton.click();
        await this.addNewMessageButton.click();

        await this.jsonEditor.focus();
        await this.jsonEditor.fill(jsonContent);
        await this.addMessageButton.click();

        await expect(this.page.getByText(messageId, { exact: true })).toBeAttached();

        await this.modalCloseButton.click();

        await expect(this.modal).toBeHidden();
    }
}
