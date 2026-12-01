import { onAssetDetail } from './assetDetailActions';
import { waitForVisible } from '../support/utils';

class AccountOverviewActions {
    async waitForScreen() {
        await waitForVisible(by.id('@screen/AccountOverview'));
    }

    async openSettings() {
        const settingsButton = element(by.id('@account-overview/settings-button'));
        await waitForVisible(settingsButton);
        await settingsButton.tap();
        await waitForVisible(by.id('@screen/AccountSettings'));
    }

    async openNativeAsset() {
        const nativeAsset = element(
            by
                .id('@accountList/item/native-balance')
                .withAncestor(by.id('@screen/AccountOverview')),
        );
        await waitForVisible(nativeAsset);
        await nativeAsset.tap();
        await onAssetDetail.waitForScreen();
    }

    async openToken(tokenName: string) {
        const token = element(by.text(tokenName).withAncestor(by.id('@screen/AccountOverview')));
        await waitForVisible(token);
        await token.tap();
        await onAssetDetail.waitForScreen();
    }
}

export const onAccountOverview = new AccountOverviewActions();
