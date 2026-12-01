import { scrollUntilVisible, waitForVisible } from '../support/utils';

class AssetDetailActions {
    async waitForScreen() {
        await waitForVisible(by.id('@screen/AssetDetail'));
    }

    async openSend() {
        const sendButton = element(by.id('@assets/asset-detail/send-button'));
        await waitForVisible(sendButton);
        await sendButton.tap();
    }

    async openReceive() {
        const receiveButton = element(by.id('@assets/asset-detail/receive-button'));
        await waitForVisible(receiveButton);
        await receiveButton.tap();
    }

    async scrollToElement(target: Detox.IndexableNativeElement) {
        await scrollUntilVisible(target, {
            scrollViewTestId: '@assets/asset-detail/transactions',
            // Start below the price chart, which handles its own pan gestures.
            startPositionY: 0.8,
        });
    }
}

export const onAssetDetail = new AssetDetailActions();
