import { isElementVisible, scrollUntilVisible, wait, waitForVisible } from '../../support/utils';

export class TradingActions {
    readonly DOUBLE_LONG_TIMEOUT = 60_000;
    readonly SHORT_TIMEOUT = 5_000;
    readonly BOTTOM_SHEET_ANIMATION_DURATION = 1_000;
    // Enough to lift the last link of the Trade screen above the floating tab bar.
    readonly FLOATING_TAB_BAR_SCROLL_OFFSET = 300;

    readonly testIdPrefix: string;

    constructor(
        screenPrefix:
            | 'buy'
            | 'buy-preview'
            | 'sell'
            | 'exchange'
            | 'exchange-approval'
            | 'history'
            | 'exchange-preview'
            | 'exchange-revoke'
            | 'exchange-fees'
            | 'transaction-review'
            | 'sell-preview'
            | 'sell-completion'
            | 'sell-fees',
    ) {
        this.testIdPrefix = `@trading/${screenPrefix}/`;
    }

    getTestId(suffix: string) {
        return this.testIdPrefix + suffix;
    }

    getElementById(suffix: string) {
        return element(by.id(this.getTestId(suffix)));
    }

    async closeBottomSheet() {
        await waitForVisible(by.id('@bottom-sheet/header/close-button'));
        await element(by.id('@bottom-sheet/header/close-button')).tap();
        await this.waitForBottomSheetAnimation();
    }

    waitForBottomSheetAnimation() {
        return wait(this.BOTTOM_SHEET_ANIMATION_DURATION);
    }

    async scrollScreenToBottom() {
        await element(by.id('@screen/mainScrollView')).scrollTo('bottom');
    }

    async scrollScreenToTop() {
        await element(by.id('@screen/mainScrollView')).scrollTo('top');
    }

    async viewHowTradingWorks() {
        // Scroll to bottom of the page and view how trading works sheet.
        // `scrollScreenToBottom` is not used because it accidentally clicks on links at the bottom on iOS.
        const howTradingWorksButton = element(by.text('How trading works'));
        await scrollUntilVisible(howTradingWorksButton, { scrollVisibilityThreshold: 100 });
        // Detox can report the last link as visible while it is under the floating tab bar.
        if (device.getPlatform() === 'ios' && (await isElementVisible(by.id('@tabBar/floating')))) {
            await this.scrollAboveFloatingTabBar();
        }
        await howTradingWorksButton.tap();
        await this.closeBottomSheet();
    }

    private async scrollAboveFloatingTabBar() {
        try {
            await element(by.id('@screen/mainScrollView')).scroll(
                this.FLOATING_TAB_BAR_SCROLL_OFFSET,
                'down',
            );
        } catch (error) {
            // Detox refuses to scroll a list that is already at its end.
            if (!String(error).includes('Unable to scroll')) throw error;
        }
    }

    async expectBrowserAuthTriggered() {
        await this.scrollScreenToTop();
        await waitForVisible(by.text('E2E: Browser auth simulated'));
    }
}
