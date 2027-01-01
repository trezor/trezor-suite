import { events } from '@suite-common/analytics';
import { TestCategory, TestPriority, TestStream, createTestAnnotation } from '@trezor/e2e-utils';

import { expect, test } from '../../support/fixtures';

const REFERRAL_LINK_PATTERN = /^https:\/\/trezor\.io\/ref\/[A-Z2-9]{8}$/;
const AVAILABLE_VOUCHER_NUMBER = 7;

test.use({ webClipboardRead: true });

test.describe('Refer a Friend', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.beforeEach(async ({ analytics, onboardingPage, settingsPage, referAFriendMock }) => {
        analytics.recordAnalytics();
        await onboardingPage.completeOnboarding();
        await settingsPage.navigateTo('application');
        await settingsPage.toggleDebugModeInSettings();
        await settingsPage.navigateTo('debug');
        await settingsPage.debugTab.setReferAFriendApiUrl(referAFriendMock.url);
        // Temporary: the message system keeps Refer a Friend hidden until its rollout.
        await settingsPage.debugTab.enableReferAFriend();
    });

    test(
        'User can join, share, leave and rejoin the program without referral data reaching analytics',
        {
            annotation: createTestAnnotation({
                testCase:
                    'Verify that the user can join the Refer a Friend program, copy the referral link and a voucher code, leave the program and rejoin it with the same link, and that analytics carry only the action of each step',
                category: TestCategory.Engagement,
                priority: TestPriority.High,
                stream: TestStream.Growth,
            }),
        },
        async ({ analytics, clipboard, referAFriendMock, referAFriendPage }) => {
            await test.step('Join the program', async () => {
                await referAFriendPage.navigateTo();
                await referAFriendPage.join();
                await expect(referAFriendPage.link).toHaveValue(REFERRAL_LINK_PATTERN);
                expect(referAFriendMock.getAccounts()).toMatchObject([{ status: 'active' }]);
            });

            const referralLink = await referAFriendPage.link.inputValue();

            await test.step('Copy the referral link', async () => {
                await referAFriendPage.copyLinkButton.click();
                await clipboard.expectText(referralLink);
            });

            await test.step('Copy a voucher code', async () => {
                const voucherCopyButton =
                    referAFriendPage.voucherCopyButton(AVAILABLE_VOUCHER_NUMBER);
                const voucherCode = await voucherCopyButton.innerText();
                await voucherCopyButton.click();
                await clipboard.expectText(voucherCode);
            });

            await test.step('Leave the program', async () => {
                await referAFriendPage.leave();
                await expect(referAFriendPage.joinButton).toBeVisible();
                await expect(referAFriendPage.linkCard).toBeHidden();
                expect(referAFriendMock.getAccounts()).toMatchObject([{ status: 'left' }]);
            });

            await test.step('Rejoin the program with the same link', async () => {
                await referAFriendPage.join();
                await expect(referAFriendPage.link).toHaveValue(referralLink);
                expect(referAFriendMock.getAccounts()).toMatchObject([{ status: 'active' }]);
            });

            await test.step('Analytics carry only the action of each step', async () => {
                await expect
                    .poll(() =>
                        analytics.findEventPayloadsByType(events.promoReferAFriendEvent.name),
                    )
                    .toEqual([
                        { action: 'join' },
                        { action: 'copy-link' },
                        { action: 'copy-voucher' },
                        { action: 'leave' },
                        { action: 'join' },
                    ]);
            });

            await test.step('No analytics event carries referral data', () => {
                const confidentialValues = referAFriendMock
                    .getAccounts()
                    .flatMap(({ publicKey, code, vouchers }) => [
                        publicKey,
                        code,
                        ...vouchers.flatMap(voucher => voucher.code ?? []),
                    ]);

                analytics.expectNoRequestToContain([referralLink, ...confidentialValues]);
            });
        },
    );

    // Optional: a secondary path to the join flow, which the main test covers on every PR.
    test.describe('Cancelled join', { tag: ['@optional'] }, () => {
        test.use({ ignoreToastErrors: ['Cancelled'] });

        test(
            'User can cancel joining the program on the device',
            {
                annotation: createTestAnnotation({
                    testCase:
                        'Verify that rejecting the join on the device creates no referral account and analytics report only the cancellation',
                    category: TestCategory.Engagement,
                    priority: TestPriority.Medium,
                    stream: TestStream.Growth,
                }),
            },
            async ({ analytics, referAFriendMock, referAFriendPage }) => {
                await referAFriendPage.navigateTo();
                await referAFriendPage.rejectJoinOnDevice();
                await expect(referAFriendPage.joinButton).toBeVisible();
                expect(referAFriendMock.getAccounts()).toEqual([]);

                await expect
                    .poll(() =>
                        analytics.findEventPayloadsByType(events.promoReferAFriendEvent.name),
                    )
                    .toEqual([{ action: 'cancel-join' }]);
            },
        );
    });
});
