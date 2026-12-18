/* eslint-disable react-hooks/rules-of-hooks */
import type { Page } from '@playwright/test';

import { checkEvoluRelayServerRunning } from '@suite-common/e2e-evolu-client';
import { asNetworkSymbol } from '@trezor/network-module-types';
import type { PerfMetrics } from '@trezor/perf-e2e';

import { AccountSyncFixture } from './accountSync';
import { AnalyticsFixture, AnalyticsHelper } from './analytics';
import { AnvilFork } from './anvil';
import { AnvilBlockbook, BLOCKBOOK_STARTUP_TIMEOUT_MS } from './anvilBlockbook';
import type { AnvilForkOptions } from './anvilNetworks';
import { ClipboardFixture } from './clipboard';
import { isDesktopProject } from './common';
import { databaseTabFixture } from './databaseTabFixture';
import {
    LIGHTHOUSE_FIXTURE_TIMEOUT,
    LighthouseMode,
    getLighthouseMode,
} from '../performance/lighthouseConfig';
import { type LighthouseFlow, startLighthouseFlow } from '../performance/lighthouseTimespan';
import { measurePerformance } from '../performance/perfMeasure';
import { EvoluClient } from './helpers/evoluClient';
import { IndexedDbFixture } from './indexedDb';
import { BlockbookMock } from './mocks/blockBookMock';
import { EarnStakingApiMock } from './mocks/earnStakingApiMock';
import { FirmwareReleaseConfigMock } from './mocks/firmwareReleaseConfigMock';
import { MetadataMock } from './mocks/metadataMock';
import { SolanaStakingMock } from './mocks/solanaStakingMock';
import { TradingMock } from './mocks/trading/tradingMock';
import { TradingResponses, observeTradingResponses } from './mocks/trading/tradingResponses';
import { TronEarnApiMock } from './mocks/tronEarnApiMock';
import { YieldMock } from './mocks/yieldMock';
import { ActivityPage } from './pageObjects/activityPage';
import { AnalyticsSection } from './pageObjects/analyticsSection';
import { AssetDetailPage } from './pageObjects/assetDetailPage';
import { AssetsSection } from './pageObjects/assetsSection';
import { ConnectPermissionsModal } from './pageObjects/connectPermissionsModal';
import { ConnectSelectAccountModal } from './pageObjects/connectSelectAccountModal';
import { DashboardPage } from './pageObjects/dashboardPage';
import { DevicePrompt } from './pageObjects/devicePrompt';
import { EarnNutshellModal } from './pageObjects/earnNutshellModal';
import { GuidePanel } from './pageObjects/guidePanel';
import { HomeAssetsSection } from './pageObjects/homeAssetsSection';
import { MetadataPage } from './pageObjects/metadata/metadataPage';
import { OnboardingPage } from './pageObjects/onboarding/onboardingPage';
import { PaginationControl } from './pageObjects/pagination';
import { PromoBanner } from './pageObjects/promoBanner';
import { RecoveryModal } from './pageObjects/recoveryModal';
import { SettingsPage } from './pageObjects/settings/settingsPage';
import { SidebarBannersSection } from './pageObjects/sidebarBannersSection';
import { EarnStakingDashboardSection } from './pageObjects/staking/earnStakingDashboardSection';
import { StakingSection } from './pageObjects/staking/stakingSection';
import { TronStakingSection } from './pageObjects/staking/tronStakingSection';
import { ToastSection } from './pageObjects/toastSection';
import { FeeSection } from './pageObjects/trading/feeSection';
import { TradingPage } from './pageObjects/trading/tradingPage';
import { TrezorInput } from './pageObjects/trezorInput';
import { TxSimulationModal } from './pageObjects/txSimulationModal';
import { WalletPage } from './pageObjects/walletPage';
import { YieldConsentModal } from './pageObjects/yield/yieldConsentModal';
import { YieldFlowSection } from './pageObjects/yield/yieldFlowSection';
import { YieldSection } from './pageObjects/yield/yieldSection';
import { SurfpoolFork, type SurfpoolForkOptions } from './surfpool';
import { suiteBaseTest } from './testExtends/suiteBaseFixture';
import { TradingStoreFixture } from './tradingStore';

type Fixtures = {
    activityPage: ActivityPage;
    dashboardPage: DashboardPage;
    settingsPage: SettingsPage;
    guidePanel: GuidePanel;
    walletPage: WalletPage;
    onboardingPage: OnboardingPage;
    analyticsSection: AnalyticsSection;
    devicePrompt: DevicePrompt;
    recoveryModal: RecoveryModal;
    tradingPage: TradingPage;
    feeSection: FeeSection;
    assetsSection: AssetsSection;
    homeAssetsSection: HomeAssetsSection;
    assetDetailPage: AssetDetailPage;
    metadataPage: MetadataPage;
    trezorInput: TrezorInput;
    analytics: AnalyticsFixture;
    analyticsHelper: AnalyticsHelper;
    indexedDb: IndexedDbFixture;
    accountSync: AccountSyncFixture;
    databaseTab: Page;
    tradingStore: TradingStoreFixture;
    metadataMock: MetadataMock;
    blockbookMock: BlockbookMock;
    anvilFork: AnvilForkOptions;
    anvil: AnvilFork;
    anvilBlockbook: AnvilBlockbook;
    surfpoolFork: SurfpoolForkOptions;
    surfpool: SurfpoolFork;
    firmwareReleaseConfigMock: FirmwareReleaseConfigMock;
    solanaStakingMock: SolanaStakingMock;
    tradingMock: TradingMock;
    tradingResponses: TradingResponses;
    connectPermissionsModal: ConnectPermissionsModal;
    connectSelectAccountModal: ConnectSelectAccountModal;
    stakingSection: StakingSection;
    earnStakingDashboardSection: EarnStakingDashboardSection;
    tronStakingSection: TronStakingSection;
    tronEarnApiMock: TronEarnApiMock;
    earnStakingApiMock: EarnStakingApiMock;
    earnNutshellModal: EarnNutshellModal;
    yieldSection: YieldSection;
    yieldFlowSection: YieldFlowSection;
    yieldConsentModal: YieldConsentModal;
    yieldMock: YieldMock;
    txSimulationModal: TxSimulationModal;
    paginationControl: PaginationControl;
    toastSection: ToastSection;
    sidebarBannersSection: SidebarBannersSection;
    clipboard: ClipboardFixture;
    evoluClient: EvoluClient;
    perf: {
        /**
         * Wraps an interaction a test already performs and holds it to the limits of its scenario.
         * Returns null where the interaction ran unmeasured (e.g. a coverage-instrumented web build).
         */
        measure: (
            scenario: string,
            interaction: () => Promise<void>,
        ) => Promise<PerfMetrics | null>;
    };
    promoBanner: PromoBanner;
    lighthouseFlow: LighthouseFlow;
};

const test = suiteBaseTest.extend<Fixtures>({
    activityPage: async ({ page }, use) => {
        await use(new ActivityPage(page));
    },
    dashboardPage: async ({ page, device, devicePrompt }, use) => {
        await use(new DashboardPage(page, device, devicePrompt));
    },
    settingsPage: async ({ page, device }, use) => {
        await use(new SettingsPage(page, device));
    },
    guidePanel: async ({ page }, use) => {
        await use(new GuidePanel(page));
    },
    walletPage: async ({ page, tradingResponses }, use) => {
        await use(new WalletPage(page, tradingResponses));
    },
    onboardingPage: async ({ page, device, devicePrompt, analyticsSection, settingsPage }, use) => {
        await use(new OnboardingPage(page, device, devicePrompt, analyticsSection, settingsPage));
    },
    analyticsSection: async ({ page }, use) => {
        await use(new AnalyticsSection(page));
    },
    devicePrompt: async ({ page, device }, use) => {
        await use(new DevicePrompt(page, device));
    },
    recoveryModal: async ({ page }, use) => {
        await use(new RecoveryModal(page));
    },
    tradingPage: async ({ page, devicePrompt, target, tradingResponses }, use) => {
        await use(new TradingPage(page, devicePrompt, target, tradingResponses));
    },
    feeSection: async ({ page }, use) => {
        await use(new FeeSection(page));
    },
    assetDetailPage: async ({ page }, use) => {
        await use(new AssetDetailPage(page));
    },
    homeAssetsSection: async ({ page }, use) => {
        await use(new HomeAssetsSection(page));
    },
    assetsSection: async ({ page }, use) => {
        await use(new AssetsSection(page));
    },
    metadataPage: async ({ page, device, settingsPage, devicePrompt }, use) => {
        await use(new MetadataPage(page, device, settingsPage, devicePrompt));
    },
    trezorInput: async ({ page, device }, use) => {
        await use(new TrezorInput(page, device));
    },
    analytics: async ({ page }, use) => {
        await use(new AnalyticsFixture(page));
    },
    analyticsHelper: async ({ page }, use) => {
        await use(new AnalyticsHelper(page));
    },
    databaseTab: databaseTabFixture,
    indexedDb: async ({ page }, use) => {
        await use(new IndexedDbFixture(page));
    },
    accountSync: async ({ page }, use) => {
        await use(new AccountSyncFixture(page));
    },
    tradingStore: async ({ page }, use) => {
        await use(new TradingStoreFixture(page));
    },
    metadataMock: async ({ page }, use) => {
        const metadataMock = new MetadataMock(page);
        await use(metadataMock);
        await metadataMock.stop();
    },
    blockbookMock: async ({}, use) => {
        const blockbookMock = new BlockbookMock();
        await use(blockbookMock);
        blockbookMock.stop();
    },
    anvilFork: [{ symbol: asNetworkSymbol('eth') }, { option: true }],
    anvil: async ({ anvilFork }, use) => {
        const anvil = new AnvilFork(anvilFork);
        await anvil.start();
        await use(anvil);
        await anvil.stop();
    },
    anvilBlockbook: [
        async ({ anvil }, use) => {
            const anvilBlockbook = new AnvilBlockbook(anvil);
            await anvilBlockbook.start();
            await use(anvilBlockbook);
            await anvilBlockbook.stop();
        },
        // Own timeout, so a slow Blockbook start does not eat the test's time.
        { timeout: BLOCKBOOK_STARTUP_TIMEOUT_MS + 60_000 },
    ],
    surfpoolFork: [{}, { option: true }],
    surfpool: async ({ surfpoolFork }, use, testInfo) => {
        const surfpool = new SurfpoolFork(surfpoolFork);
        await surfpool.start();
        await use(surfpool);
        if (testInfo.status !== testInfo.expectedStatus) {
            await testInfo.attach('surfpool.log', {
                body: surfpool.logTail,
                contentType: 'text/plain',
            });
            console.warn(`[surfpool] log tail of a failed test:\n${surfpool.logTail}`);
        }
        await surfpool.stop();
    },
    firmwareReleaseConfigMock: async ({ page, device, trezorUserEnv }, use) => {
        const firmwareReleaseConfigMock = new FirmwareReleaseConfigMock(
            page,
            device,
            trezorUserEnv,
        );
        await use(firmwareReleaseConfigMock);
        await firmwareReleaseConfigMock.stop();
    },
    solanaStakingMock: async ({ page }, use) => {
        const solanaStakingMock = new SolanaStakingMock(page);
        await solanaStakingMock.start();
        await use(solanaStakingMock);
        await solanaStakingMock.stop();
    },
    // tradingResponses import ensures early start of listeners, so we don't miss any responses in beforeEach
    tradingMock: async ({ page, tradingResponses: _tradingResponses }, use) => {
        const tradingMock = new TradingMock(page);
        await use(tradingMock);
        await tradingMock.stop();
    },
    tradingResponses: async ({ page }, use) => {
        await use(await observeTradingResponses(page));
    },
    connectSelectAccountModal: async ({ page }, use) => {
        await use(new ConnectSelectAccountModal(page));
    },
    connectPermissionsModal: async ({ page }, use) => {
        await use(new ConnectPermissionsModal(page));
    },
    stakingSection: async ({ page }, use) => {
        await use(new StakingSection(page));
    },
    earnStakingDashboardSection: async ({ page }, use) => {
        await use(new EarnStakingDashboardSection(page));
    },
    tronStakingSection: async ({ page }, use) => {
        await use(new TronStakingSection(page));
    },
    earnStakingApiMock: async ({ page }, use) => {
        const earnStakingApiMock = new EarnStakingApiMock(page);
        await earnStakingApiMock.start();
        await use(earnStakingApiMock);
    },
    // Started after the shared staking mock, so its representative list answers the Tron stats.
    tronEarnApiMock: async ({ page, earnStakingApiMock: _earnStakingApiMock }, use) => {
        const tronEarnApiMock = new TronEarnApiMock(page);
        await tronEarnApiMock.start();
        await use(tronEarnApiMock);
    },
    earnNutshellModal: async ({ page }, use) => {
        await use(new EarnNutshellModal(page));
    },
    yieldSection: async ({ page }, use) => {
        await use(new YieldSection(page));
    },
    yieldFlowSection: async ({ page, device, devicePrompt }, use) => {
        await use(new YieldFlowSection(page, device, devicePrompt));
    },
    yieldConsentModal: async ({ page }, use) => {
        await use(new YieldConsentModal(page));
    },
    yieldMock: async ({ page }, use) => {
        await use(new YieldMock(page));
    },
    txSimulationModal: async ({ page }, use) => {
        await use(new TxSimulationModal(page));
    },
    paginationControl: async ({ page }, use) => {
        await use(new PaginationControl(page));
    },
    toastSection: async ({ page }, use) => {
        await use(new ToastSection(page));
    },
    sidebarBannersSection: async ({ page }, use) => {
        await use(new SidebarBannersSection(page));
    },
    clipboard: async ({ page, electronApp, target, webClipboardRead }, use) => {
        if (!isDesktopProject(target) && !webClipboardRead) {
            throw new Error(
                'Reading the clipboard in the web app requires test.use({ webClipboardRead: true }).',
            );
        }
        const clipboard = new ClipboardFixture(page, electronApp);
        await clipboard.clear();
        await use(clipboard);
    },
    evoluClient: async ({}, use) => {
        await checkEvoluRelayServerRunning();
        const evoluClient = new EvoluClient();
        await use(evoluClient);
        await evoluClient.dispose();
    },
    // The timespan must wrap measurePerformance, or opening it lands inside the measured time.
    perf: async ({ page, target, measurePerf, lighthouseFlow }, use, testInfo) => {
        if (!measurePerf) {
            throw new Error('perf.measure requires test.use({ measurePerf: true }).');
        }
        await use({
            measure: (scenario, interaction) =>
                lighthouseFlow.recordStep(scenario, () =>
                    measurePerformance(page, testInfo, target, scenario, interaction),
                ),
        });
    },
    promoBanner: async ({ page }, use) => {
        await use(new PromoBanner(page));
    },
    lighthouseFlow: [
        async ({ page, electronApp }, use, testInfo) => {
            const flow = await startLighthouseFlow({ page, electronApp, testInfo });
            await flow.recordWholeTest(() => use(flow));
            await flow.finish();
        },
        // Attaching and auditing must not eat into the test's own timeout.
        { auto: getLighthouseMode() === LighthouseMode.Test, timeout: LIGHTHOUSE_FIXTURE_TIMEOUT },
    ],
});

export { test };
export { expect } from './testExtends/customMatchers';
