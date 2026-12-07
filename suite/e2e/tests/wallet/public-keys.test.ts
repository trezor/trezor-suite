import { TestStream } from '@trezor/e2e-utils';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { T3T1_FIRST_PAGE_KEY_LENGTH } from '../../support/common';
import { expect, test } from '../../support/fixtures';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const testCases: { symbol: NetworkSymbol; xpub: string }[] = [
    {
        symbol: asNetworkSymbol('btc'),
        xpub: 'zpub6qg8ncjmySnBmRKsVc6TE3ojd89P9Ss3r7j3K121p4QJ9YAfSgy6yM1ikhxPdLxdCQvoFU73gwPDjxcGNVFo1hBUGTJZvgfrGQZ4WXDo5PF',
    },
    {
        symbol: asNetworkSymbol('ltc'),
        xpub: 'zpub6rCPNJ3Fm3ZLoj34ZRaYRFTWugZERyvZhuXYX6bdHqn94aFofL6R5W3iSQa2Ayagd8WKWVMsZvNH4AcXhYgiQmm2SnjqRZibGEZDtazWoWf',
    },
    {
        symbol: asNetworkSymbol('ada'),
        xpub: '255eb541a4c62cb774a2a74b4309001060708d31124c481c2fd67f7c0005ce2cc8a57c0bc10b630d30874620547c4e9f908b0ab239e75ee8eb38769b8163710c',
    },
];

test.describe('Public Keys', { tag: ['@T3W1', '@T3T1'] }, () => {
    test.use({
        deviceSetup: {
            mnemonic: 'town grace cat forest dress dust trick practice hair survey pupil regular',
        },
    });

    test.beforeEach(async ({ onboardingPage }) => {
        await onboardingPage.completeOnboarding();
    });

    testCases.forEach(({ symbol, xpub }) => {
        // The ADA backend is flaky and the LTC case duplicates the BTC one.
        const tagOptions = symbol === 'btc' ? { tag: [] } : { tag: ['@optional'] };

        test(
            `Check ${symbol} XPUB`,
            {
                ...tagOptions,
                annotation: createTestAnnotation({ stream: TestStream.Wallet }),
            },
            async ({ settingsPage, walletPage, devicePrompt, device }) => {
                await test.step(`Activate coin ${symbol}`, async () => {
                    await settingsPage.changeNetworks({ enableNetworks: [symbol] });
                });

                await test.step('Verify Public key preview', async () => {
                    await walletPage.openAccount({ symbol });
                    await walletPage.accountDetailsTabButton.click();
                    await walletPage.showPublicKeyButton.click();
                    await expect(async () => {
                        const value = await devicePrompt.outputValue.innerText();

                        expect(value.replace(/\s+/g, '')).toBe(xpub);
                    }).toPass({ timeout: 25000 });
                });

                await test.step('Display and Verify Public key again', async () => {
                    await expect(device).toShowOnDisplay({
                        T3W1: {
                            header: {
                                title: symbol === 'ada' ? 'Public key' : 'Public key (XPUB)',
                            },
                            body: [transformAddress(xpub, 'fullLine')],
                            actions: { right_button: 'Confirm' },
                        },
                        T3T1: {
                            header: { title: symbol === 'ada' ? 'Public key' : 'XPUB' },
                            body: [
                                xpub.length > T3T1_FIRST_PAGE_KEY_LENGTH
                                    ? [
                                          ...device.wrapText(
                                              xpub.slice(0, T3T1_FIRST_PAGE_KEY_LENGTH),
                                          ),
                                          '...',
                                      ]
                                    : device.wrapText(xpub),
                            ],
                        },
                    });
                    await devicePrompt.waitForPromptAndConfirm();

                    const value = await devicePrompt.outputValue.innerText();

                    expect(value.replace(/\s+/g, '')).toBe(xpub);
                });
            },
        );
    });
});
