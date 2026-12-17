import type { Page } from '@playwright/test';
import type { ExchangeTrade } from 'invity-api';

import { getCryptoId } from '@suite-common/trading';
import { TestStream } from '@trezor/e2e-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';

import type { DeviceFixture } from '../../support/device';
import { expect, test } from '../../support/fixtures';
import type { TradingResponses } from '../../support/mocks/trading/tradingResponses';
import type { DevicePrompt } from '../../support/pageObjects/devicePrompt';
import type { TradingPage } from '../../support/pageObjects/trading/tradingPage';
import { createTestAnnotation } from '../../support/reporters/annotations';
import { transformAddress } from '../../support/testExtends/customMatchers';

const ethSymbol = asNetworkSymbol('eth');
const accountIndex = 2;
const fusionExchange = '1inchfusion';
const sendAmount = '3';
const usdtCryptoId = getCryptoId(ethSymbol, '0xdac17f958d2ee523a2206206994597c13d831ec7');

type FusionOrder = {
    primaryType: 'Order';
    types: { Order: { name: string }[] };
    domain: { name: string; version: string; chainId: number };
    message: { maker: string };
};

const getFusionOrder = ({ status, signData }: Partial<ExchangeTrade>): FusionOrder => {
    if (signData?.type !== 'eip712-typed-data') {
        throw new Error(
            `1inch Fusion answered ${status} without an EIP-712 order. Ethereum #3 needs a USDC allowance of at least ${sendAmount} for the 1inch Aggregation Router v6.`,
        );
    }

    return signData.data as FusionOrder;
};

const openOrderReview = async (page: Page, tradingResponses: TradingResponses) => {
    await page.expectReduxObjectToEqual('wallet.trading.exchange.formStep', 'SIGN_DATA');
    const trade = await tradingResponses.swap.trade();

    return { trade, order: getFusionOrder(trade) };
};

type StartOrderSigningParams = {
    tradingPage: TradingPage;
    devicePrompt: DevicePrompt;
    device: DeviceFixture;
    order: FusionOrder;
};

const startOrderSigning = async ({
    tradingPage,
    devicePrompt,
    device,
    order,
}: StartOrderSigningParams) => {
    await tradingPage.confirmation.confirmAndSendButton.click();
    await devicePrompt.confirmOnDevicePromptIsShown();
    await expect(device).toShowOnDisplay({
        T3W1: {
            header: { title: 'Signing address' },
            body: [transformAddress(order.message.maker.toLowerCase())],
            actions: { right_button: 'Confirm' },
        },
    });
};

type SelectFusionOfferParams = {
    tradingPage: TradingPage;
    tradingResponses: TradingResponses;
    dexProvider: string;
};

const selectFusionOffer = async ({
    tradingPage,
    tradingResponses,
    dexProvider,
}: SelectFusionOfferParams) => {
    await tradingPage.fillSwapForm({
        amount: sendAmount,
        sellAsset: {
            networkSymbol: ethSymbol,
            tokenSymbol: 'USDC',
            searchFilter: 'USDC',
            networkFilter: 'eth',
            accountIndex,
        },
        buyAsset: { searchFilter: 'USDT', networkFilter: 'eth', assetCryptoId: usdtCryptoId },
        selectReceiveAddress: async () => {
            await tradingPage.receiveAccount.selectSuiteReceiveAccount({
                symbol: ethSymbol,
                atIndex: accountIndex,
            });
        },
    });
    await expect(tradingPage.quotes.selectedProviderName).toHaveText(dexProvider);
    await expect(tradingPage.swapBestOfferButton).toBeVisible();
    getFusionOrder(await tradingResponses.swap.trade());
    await expect(tradingPage.swapBestOfferButton).toHaveTranslation('TR_TRADING_SWAP');
};

test.describe('Trading - DEX swap (1inch Fusion)', { tag: ['@T3T1', '@T3W1'] }, () => {
    // Needs USDC (≥ 3) and a USDC allowance of at least 3 for the 1inch Aggregation Router v6 on Ethereum #3 of the hidden wallet.
    // Skipped on CI in Currents until that wallet is funded.
    test.use({
        deviceSetup: {
            mnemonic: 'mnemonic_secret',
            passphrase_protection: true,
        },
    });

    test.beforeEach(
        async ({ onboardingPage, dashboardPage, settingsPage, walletPage, tradingMock }) => {
            tradingMock.setTradeFlow('swap');
            await tradingMock.setQuoteProvider(fusionExchange);
            await tradingMock.interceptSignedOrder();
            const ethBackend = await tradingMock.startBackend(ethSymbol);

            await onboardingPage.completeOnboarding();
            await settingsPage.changeNetworks({
                enableNetworks: [{ symbol: ethSymbol, backend: ethBackend }],
            });
            await dashboardPage.deviceSwitchingOpenButton.click();
            await dashboardPage.addHiddenWallet(process.env.E2E_TEST_PASSPHRASE!);
            await walletPage.openSwapTrading({ symbol: ethSymbol, atIndex: accountIndex });
        },
    );

    test(
        'User can sign a 1inch Fusion order on device',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({
            page,
            device,
            devicePrompt,
            tradingPage,
            toastSection,
            tradingMock,
            tradingResponses,
        }) => {
            const dexProvider = await tradingResponses.swap.companyName(fusionExchange);
            let trade: Required<ExchangeTrade>;
            let order: FusionOrder;

            await test.step('Select a USDC to USDT 1inch Fusion offer', async () => {
                await selectFusionOffer({ tradingPage, tradingResponses, dexProvider });
            });

            await test.step('Swap opens the order review with the quoted amount', async () => {
                await tradingPage.swapBestOfferButton.click();
                ({ trade, order } = await openOrderReview(page, tradingResponses));

                await expect(tradingPage.confirmation.provider).toHaveText(dexProvider);
                await expect(tradingPage.confirmation.receiveCryptoAmount).toHaveText(
                    /^[\d.]+ USDT$/,
                );
                const [displayedReceiveAmount] = (
                    await tradingPage.confirmation.receiveCryptoAmount.innerText()
                ).split(' ');
                expect(Number(displayedReceiveAmount)).toBeCloseTo(
                    Number(trade.receiveStringAmount),
                    1,
                );
                await expect(tradingPage.confirmation.issueBanner).toBeHidden();
                await expect(tradingPage.confirmation.confirmAndSendButton).toHaveTranslation(
                    'TR_EXCHANGE_CONFIRM_ON_TREZOR_SEND',
                );
                await toastSection.expectNoErrorToast();
            });

            await test.step('Device shows the 1inch domain and the order before signing', async () => {
                await tradingMock.setStatus('CONFIRMING');
                await startOrderSigning({ tradingPage, devicePrompt, device, order });
                await device.pressYes();

                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'EIP712Domain' },
                        body: [
                            ['name (string)'],
                            device.wrapText(order.domain.name),
                            ['version (string)'],
                            [order.domain.version],
                            ['chainId (uint256)'],
                            [String(order.domain.chainId)],
                        ],
                        actions: { right_button: 'Confirm' },
                    },
                });
                await device.pressYes();

                const orderFields = order.types.Order.map(({ name }) => name);
                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm message' },
                        body: [
                            [order.primaryType],
                            [`Contains ${orderFields.length} keys`],
                            device.wrapText(orderFields.join(', '), {
                                wrapByWords: true,
                                lengthOverride: 34,
                            }),
                        ],
                        actions: { right_button: 'Confirm' },
                    },
                    T3T1: {
                        body: [
                            [order.primaryType],
                            [`Contains ${orderFields.length} keys`],
                            [
                                'salt, maker, receiver,',
                                '\n',
                                'makerAsset, takerAsset,',
                                '\n',
                                'makingAmount,',
                                '\n',
                                'takingAmount,',
                                '...',
                            ],
                        ],
                    },
                });
                await device.pressYes();

                await expect(device).toShowOnDisplay({
                    T3W1: {
                        header: { title: 'Confirm typed data' },
                        body: [['Really sign EIP-712', '\n', 'typed data?']],
                        actions: { right_button: 'Hold to confirm' },
                    },
                });
                await device.pressYes();
            });

            await test.step('Signed order is intercepted and the swap moves to the provider', async () => {
                await expect(tradingPage.transactionDetailStatus).toHaveTranslation(
                    'TR_TRADING_DETAIL_SWAPPING_ON_PROVIDER',
                    { values: { providerName: dexProvider } },
                );

                const signedOrder = tradingMock.lastSignedOrder;
                expect(signedOrder.signature).toMatch(/^0x[0-9a-f]{130}$/i);
                expect(signedOrder.orderId).toBeTruthy();
                expect(getFusionOrder(signedOrder).message.maker.toLowerCase()).toBe(
                    signedOrder.fromAddress?.toLowerCase(),
                );
            });
        },
    );

    test(
        'Continue swap from Manage approval reaches the order signing and cancelling it shows no error',
        { annotation: createTestAnnotation({ stream: TestStream.Trade }) },
        async ({
            page,
            device,
            devicePrompt,
            tradingPage,
            toastSection,
            tradingMock,
            tradingResponses,
        }) => {
            const dexProvider = await tradingResponses.swap.companyName(fusionExchange);
            let order: FusionOrder;

            await test.step('Select a USDC to USDT 1inch Fusion offer', async () => {
                await selectFusionOffer({ tradingPage, tradingResponses, dexProvider });
            });

            await test.step('Continue swap from Manage approval opens the order review', async () => {
                await tradingPage.manageApprovalButton.click();
                await tradingPage.allowanceContinueSwapButton.click();
                ({ order } = await openOrderReview(page, tradingResponses));
                await expect(tradingPage.confirmation.provider).toHaveText(dexProvider);
                await toastSection.expectNoErrorToast();
            });

            await test.step('Cancel the 1inch order signature on device', async () => {
                await startOrderSigning({ tradingPage, devicePrompt, device, order });
                await device.pressNo();
            });

            await test.step('Review stays open with no error and no order sent', async () => {
                await devicePrompt.confirmOnDevicePromptIsHidden();
                await expect(tradingPage.confirmation.confirmAndSendButton).toBeEnabled();
                await toastSection.expectNoErrorToast();
                expect(tradingMock.hasSignedOrder).toBe(false);
            });
        },
    );
});
