import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const PATH = "m/84'/0'/0'/0/3";
const ADDRESS = 'bc1q6hr68ewf72l6r7cj6ut286x0xkwg5706jq450u';
const MESSAGE = 'hello world';
const SIGNATURE =
    'JxpInbBQH8LYgBBnRt4/QCV+HBW3hL1o1Yg85biWX1DdBTbfN96pyLL7tLQdYn+VtjvuZWJhEYbUCasjZLmih6w=';
const ELECTRUM_SIGNATURE =
    'HxpInbBQH8LYgBBnRt4/QCV+HBW3hL1o1Yg85biWX1DdBTbfN96pyLL7tLQdYn+VtjvuZWJhEYbUCasjZLmih6w=';

test.describe('Sign and verify', { tag: ['@T3W1', '@T3T1', '@windows'] }, () => {
    test.use({
        deviceSetup: { mnemonic: 'mnemonic_all' },
        webClipboardRead: true,
    });

    test.beforeEach(async ({ page, walletPage, onboardingPage, settingsPage }) => {
        await onboardingPage.completeOnboarding();
        await settingsPage.changeNetworks({ enableNetworks: [asNetworkSymbol('btc')] });
        await walletPage.openAccount();
        await page.waitForTimeout(500); // wait until is the dropdown loaded
        await walletPage.walletExtraDropDown.click();
        await walletPage.signVerifyButton.click();
    });

    /* Test case
     * 1. Pass onboarding.
     * 2. Navigate to wallet-index.
     * 3. Open sign and verify dialogue.
     * 4. Fill in message to sign
     * 5. Select address
     * 6. Press Sign and confirm on device
     * 7. Compare signature with expected value
     */

    test(
        'Signs message with standard Bitcoin signature format',
        { annotation: createTestAnnotation({ stream: TestStream.Network }) },
        async ({ page, devicePrompt, clipboard, device }) => {
            await page.getByTestId('@sign-verify/message').fill(MESSAGE);
            await page.getByTestId('@sign-verify/sign-address/input').click();
            await page.getByTestId(`@sign-verify/sign-address/option/${PATH}`).click();
            // The selected address is rendered truncated + chunked (e.g. "/3bc1q 6hr6 … jq45 0u"),
            // so match its non-elided beginning after stripping whitespace.
            await expect
                .poll(async () =>
                    (await page.getByTestId('@sign-verify/sign-address/input').innerText()).replace(
                        /\s/g,
                        '',
                    ),
                )
                .toContain(ADDRESS.slice(0, 8));
            await page.getByTestId('@sign-verify/submit').click();

            await devicePrompt.confirmOnDevicePromptIsShown();
            await expect(device).toShowOnDisplay({
                T3W1: {
                    header: { title: 'Signing address' },
                    body: [transformAddress(ADDRESS, 'fullLine')],
                    actions: { right_button: 'Continue' },
                },
            });
            await devicePrompt.waitForPromptAndConfirm(); // Confirm signing address
            await expect(device).toShowOnDisplay({
                T3W1: {
                    header: { title: 'Confirm message' },
                    body: [[MESSAGE]],
                    actions: { right_button: 'Hold to confirm' },
                },
            });
            await devicePrompt.waitForPromptAndConfirm(); // Confirm message

            await expect(page.getByTestId('@sign-verify/signature')).toHaveValue(SIGNATURE);
            await expect(page.getByTestId('@sign-verify/outcome/signed')).toBeVisible();
            await expect(page.getByTestId('@sign-verify/clear')).toBeVisible();

            await page.getByTestId('@sign-verify/copy-address').click();
            await clipboard.expectText(ADDRESS);
            await expect(page.getByTestId('@toast/copy-to-clipboard')).toBeVisible();

            await page.getByTestId('@sign-verify/copy-message').click();
            await clipboard.expectText(MESSAGE);

            await page.getByTestId('@sign-verify/copy-signature').click();
            await clipboard.expectText(SIGNATURE);

            await page.getByTestId('@sign-verify/clear').click();
            await expect(page.getByTestId('@sign-verify/outcome/signed')).toBeHidden();
            await expect(page.getByTestId('@sign-verify/clear')).toBeHidden();
            await expect(page.getByTestId('@sign-verify/submit')).toBeVisible();
            await expect(page.getByTestId('@sign-verify/submitted-address')).toBeHidden();
            await expect(page.getByTestId('@sign-verify/sign-address/input')).toBeVisible();
            await expect(page.getByTestId('@sign-verify/message')).toHaveValue('');
            await expect(page.getByTestId('@sign-verify/signature')).toHaveValue('');
            await expect(page.getByTestId('@sign-verify/copy-address')).toBeHidden();
            await expect(page.getByTestId('@sign-verify/copy-message')).toBeHidden();
            await expect(page.getByTestId('@sign-verify/copy-signature')).toBeHidden();
        },
    );

    test(
        'Signs message with Electrum-compatible signature format',
        { annotation: createTestAnnotation({ stream: TestStream.Network }) },
        async ({ page, devicePrompt, clipboard, device }) => {
            await page.getByTestId('@sign-verify/message').fill(MESSAGE);
            await page.getByTestId('@sign-verify/sign-address/input').click();
            await page.getByTestId(`@sign-verify/sign-address/option/${PATH}`).click();
            // The selected address is rendered truncated + chunked (e.g. "/3bc1q 6hr6 … jq45 0u"),
            // so match its non-elided beginning after stripping whitespace.
            await expect
                .poll(async () =>
                    (await page.getByTestId('@sign-verify/sign-address/input').innerText()).replace(
                        /\s/g,
                        '',
                    ),
                )
                .toContain(ADDRESS.slice(0, 8));
            await page.getByTestId('@sign-verify/format').click();
            await page.getByTestId('@sign-verify/format/electrum').click();
            await page.getByTestId('@sign-verify/submit').click();
            await devicePrompt.confirmOnDevicePromptIsShown();
            await expect(device).toShowOnDisplay({
                T3W1: {
                    header: { title: 'Signing address' },
                    body: [transformAddress(ADDRESS, 'fullLine')],
                    actions: { right_button: 'Continue' },
                },
            });
            await devicePrompt.waitForPromptAndConfirm(); // Confirm signing address
            await expect(device).toShowOnDisplay({
                T3W1: {
                    header: { title: 'Confirm message' },
                    body: [[MESSAGE]],
                    actions: { right_button: 'Hold to confirm' },
                },
            });
            await devicePrompt.waitForPromptAndConfirm(); // Confirm message
            await expect(page.getByTestId('@sign-verify/signature')).toHaveValue(
                ELECTRUM_SIGNATURE,
            );

            // Regression guard for #20504.
            await page.getByTestId('@sign-verify/copy-signature').click();
            await clipboard.expectText(ELECTRUM_SIGNATURE);
        },
    );

    test(
        'Verify message signed with standard Bitcoin signature format',
        { annotation: createTestAnnotation({ stream: TestStream.Network }) },
        async ({ page, devicePrompt, device }) => {
            await page.getByTestId('@sign-verify/navigation/verify').click();
            await page.getByTestId('@sign-verify/message').fill(MESSAGE);
            await page.getByTestId('@sign-verify/select-address').fill(ADDRESS);
            await page.getByTestId('@sign-verify/signature').fill(SIGNATURE);
            await page.getByTestId('@sign-verify/submit').click();

            await devicePrompt.confirmOnDevicePromptIsShown();
            await expect(device).toShowOnDisplay({
                T3W1: {
                    header: { title: 'Verify address' },
                    body: [transformAddress(ADDRESS, 'fullLine')],
                    actions: { right_button: 'Continue' },
                },
            });
            await devicePrompt.waitForPromptAndConfirm(); // Confirm signing address
            await expect(device).toShowOnDisplay({
                T3W1: {
                    header: { title: 'Confirm message' },
                    body: [[MESSAGE]],
                    actions: { right_button: 'Confirm' },
                },
            });
            await devicePrompt.waitForPromptAndConfirm(); // Confirm message
            await expect(device).toShowOnDisplay({
                T3W1: {
                    header: { title: 'Done' },
                    body: [['The signature is', '\n', 'valid.']],
                    actions: { right_button: 'Continue' },
                },
                T3T1: {
                    header: { title: 'Success' },
                    body: [['The signature is valid.']],
                },
            });
            await devicePrompt.waitForPromptAndConfirm(); // Confirmation that signature is valid

            await expect(page.getByTestId('@toast/verify-message-success')).toBeVisible();
            await expect(page.getByTestId('@sign-verify/outcome/verified')).toBeVisible();
        },
    );

    test.describe('Altered message', { tag: ['@optional'] }, () => {
        test.use({ ignoreToastErrors: ['Message verification error'] });

        test(
            'Verify fails when the message does not match the signature',
            { annotation: createTestAnnotation({ stream: TestStream.Network }) },
            async ({ page }) => {
                await page.getByTestId('@sign-verify/navigation/verify').click();
                await page.getByTestId('@sign-verify/message').fill(`${MESSAGE}!`);
                await page.getByTestId('@sign-verify/select-address').fill(ADDRESS);
                await page.getByTestId('@sign-verify/signature').fill(SIGNATURE);
                await page.getByTestId('@sign-verify/submit').click();

                await expect(page.getByTestId('@sign-verify/outcome/failed')).toHaveTranslation(
                    'TR_VERIFICATION_FAILED_BADGE',
                );
                await expect(page.getByTestId('@toast/verify-message-error')).toBeVisible();
                await expect(page.getByTestId('@sign-verify/outcome/verified')).toBeHidden();
                await expect(page.getByTestId('@toast/verify-message-success')).toBeHidden();
                await expect(page.getByTestId('@sign-verify/submit')).toBeVisible();
                await expect(page.getByTestId('@sign-verify/clear')).toBeHidden();
            },
        );
    });
});
