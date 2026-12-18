import { onAccountOverview } from './accountOverviewActions';
import { scrollUntilVisible, waitForVisible } from '../support/utils';

type OpenAccountOverviewParams = {
    accountName: string;
};

class AccountsActions {
    async addAccount() {
        await waitForVisible(by.id('@accountList'));
        await element(by.id('@accountList')).scrollTo('top');
        const addAccountButtonId = '@myAssets/addAccountButton/import';
        await waitForVisible(by.id(addAccountButtonId));
        await element(by.id(addAccountButtonId)).tap();
        await waitForVisible(by.id('@screen/SelectNetwork'));
    }

    async openAccountOverview({ accountName }: OpenAccountOverviewParams) {
        const account = element(by.text(accountName).withAncestor(by.id('@accountList')));
        await scrollUntilVisible(account, { scrollViewTestId: '@accountList' });
        await account.tap();
        await onAccountOverview.waitForScreen();
    }
}

export const onAccounts = new AccountsActions();
