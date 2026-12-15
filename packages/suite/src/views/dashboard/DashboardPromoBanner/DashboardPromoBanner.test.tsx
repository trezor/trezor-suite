import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MotionConfig } from 'framer-motion';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { prepareFlagsReducer } from '@suite/flags';
import { Feature } from '@suite-common/message-system';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { blackFridayHolidayBannerTypes } from '@suite-common/suite-constants';
import { type MessageSystem } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { DeviceModelInternal } from '@trezor/device-utils';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { DashboardPromoBanner } from './DashboardPromoBanner';
import { type MockSuiteState, mockInitialAppState } from '../../../../mocks/mockInitialAppState';

const flagsReducer = prepareFlagsReducer({
    actionTypes: { storageLoad: mockActionType('storageLoad') },
    reducers: { storageLoadFlags: mockReducer() },
});

const config: MessageSystem = {
    version: 1,
    timestamp: '2026-11-02T00:00:00Z',
    sequence: 1,
    actions: blackFridayHolidayBannerTypes.map((bannerType, index) => ({
        conditions: [],
        message: {
            id: bannerType,
            priority: 7 - index,
            dismissible: true,
            variant: 'info',
            category: 'feature',
            content: { en: 'Placeholder', es: '', cs: '', de: '', fr: '', pt: '' },
            feature: [
                { domain: Feature.banners.dashboard.promo, visibleBanner: bannerType, flag: true },
            ],
        },
    })),
};

describe('DashboardPromoBanner targeting', () => {
    it.each([
        {
            model: DeviceModelInternal.T3W1,
            expectedBanners: [
                'bfh26-ts7-accessory-pack',
                'bfh26-keep-metal',
                'bfh26-ts3-gift',
                'bfh26-ts3-backup',
                'bfh26-ts7-complete-kit',
                'bfh26-egift-card',
            ],
        },
        {
            model: DeviceModelInternal.T3B1,
            expectedBanners: [
                'bfh26-keep-metal',
                'bfh26-ts3-gift',
                'bfh26-ts7-complete-kit',
                'bfh26-egift-card',
                'bfh26-ts7-upgrade',
            ],
        },
    ] as const)(
        'targets $model and links every offer to holiday deals',
        async ({ model, expectedBanners }) => {
            const btc = asNetworkSymbol('btc');
            const device = mockSuiteDevice(
                { remember: true, connected: false },
                {
                    internal_model: model,
                    capabilities: ['Capability_Bitcoin'],
                },
            );
            const initialState: MockSuiteState = {
                ...mockInitialAppState,
                networks: mockNetworksState([btc]),
                device: {
                    ...mockInitialAppState.device,
                    selectedDevice: device,
                },
                wallet: {
                    ...mockInitialAppState.wallet,
                    settings: { ...mockInitialAppState.wallet.settings, enabledNetworks: [btc] },
                },
                messageSystem: {
                    ...mockInitialAppState.messageSystem,
                    config,
                    validMessages: {
                        ...mockInitialAppState.messageSystem.validMessages,
                        feature: [...blackFridayHolidayBannerTypes],
                    },
                },
            };
            const { services } = createTestCompositionRoot<
                WithServices<DesktopAnalyticsDep>,
                MockSuiteState
            >({
                preloadedState: initialState,
                reducer: (state = initialState, action) => ({
                    ...state,
                    flags: flagsReducer(state.flags, action),
                }),
                services: () => ({ analytics: mockDesktopAnalytics() }),
            });

            // Each slide change waits for a real 0.6 s exit animation, which pushed this test
            // past Jest's 5 s timeout on busy CI runners.
            renderWithProviders(
                services,
                <MotionConfig skipAnimations>
                    <DashboardPromoBanner deviceKey={device.key} />
                </MotionConfig>,
            );

            expect(screen.getAllByRole('button', { name: /Show promo banner/ })).toHaveLength(
                expectedBanners.length,
            );

            for (const [index, bannerType] of expectedBanners.entries()) {
                await userEvent.click(
                    screen.getByTestId(`@dashboard/promo-banner/carousel-indicator-${index}`),
                );
                const cta = await screen.findByTestId(
                    `@dashboard/promo-banner/${bannerType}/button`,
                );
                const href = new URL(cta.getAttribute('href')!);

                expect(href.origin).toBe('https://trezor.io');
                expect(href.pathname).toBe('/holiday-deals');
                expect(href.searchParams.get('utm_source')).toBe('trezor-suite');
                expect(href.searchParams.get('utm_campaign')).toBe('holiday-2026');
                expect(href.searchParams.get('utm_content')).toBe(bannerType);

                if (index > 0) {
                    await waitFor(() => {
                        expect(
                            screen.queryByTestId(
                                `@dashboard/promo-banner/${expectedBanners[index - 1]}/button`,
                            ),
                        ).not.toBeInTheDocument();
                    });
                }
            }

            await userEvent.click(screen.getByTestId('@dashboard/promo-banner/close-button'));

            await waitFor(() => {
                expect(
                    screen.queryByTestId(
                        `@dashboard/promo-banner/${expectedBanners.at(-1)}/button`,
                    ),
                ).not.toBeInTheDocument();
            });
            expect(
                screen.getByTestId(`@dashboard/promo-banner/${expectedBanners[0]}/button`),
            ).toBeVisible();
            expect(screen.getAllByRole('button', { name: /Show promo banner/ })).toHaveLength(
                expectedBanners.length - 1,
            );
        },
    );
});
