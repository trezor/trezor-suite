import { selectSelectedAccount } from '@suite/account';
import { Translation } from '@suite/intl';
import {
    injectSuiteRouterHistory,
    isAccountTabRoute,
    resolveEffectiveBackgroundRouteName,
    selectRoute,
} from '@suite/router';
import { useServices } from '@trezor/dependency-injection';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useIsAssetFirstHome } from '#src/views/home/useIsAssetFirstHome';

import { AccountFolderName } from './AccountFolderName';
import { AccountName } from './AccountName/AccountName';
import { AccountSubpageName } from './AccountName/AccountSubpageName';
import { isAccountAddressInHeader } from './AccountName/isAccountAddressInHeader';
import { AssetDetailName } from './AssetDetailName';
import { BasicName } from './BasicName';
import { EarnPositionsName } from './EarnPositionsName';
import { HiddenTokensName } from './HiddenTokensName';
import { InactiveTokensName } from './InactiveTokensName';
import { SettingsName } from './SettingsName';

export const PageName = () => {
    const isHomeTableActive = useIsAssetFirstHome();
    const route = useSelector(selectRoute);
    const { suiteRouterHistory } = useServices(injectSuiteRouterHistory);
    const currentRoute = resolveEffectiveBackgroundRouteName(
        route,
        suiteRouterHistory.getLocation(),
    );
    const selectedAccount = useSelector(selectSelectedAccount);
    const isAccountTabPage = isAccountTabRoute(currentRoute);

    // TODO: does not work properly with foreground apps, e.g. FW update,
    // as the `route` does not indicate the current page
    // (however location.pathname does)
    if (currentRoute === 'suite-account-folder') {
        return <AccountFolderName />;
    }

    if (currentRoute === 'suite-manage-accounts') {
        return (
            <BasicName>
                <Translation id="TR_MANAGE_ACCOUNTS" />
            </BasicName>
        );
    }

    if (currentRoute === 'suite-hidden-tokens') {
        return <HiddenTokensName />;
    }

    if (currentRoute === 'wallet-tokens-hidden' && isHomeTableActive) {
        return <HiddenTokensName isAccountScoped />;
    }

    if (currentRoute === 'wallet-tokens-inactive' && isHomeTableActive) {
        return <InactiveTokensName />;
    }

    if (currentRoute === 'suite-asset') {
        return <AssetDetailName />;
    }

    if (currentRoute?.includes('settings')) {
        return <SettingsName />;
    }

    if (currentRoute === 'earn-positions') {
        return <EarnPositionsName />;
    }

    if (currentRoute?.includes('earn')) {
        return (
            <BasicName>
                <Translation id="TR_EARN" />
            </BasicName>
        );
    }

    if (currentRoute === 'notifications-index') {
        return (
            <BasicName>
                <Translation id="TR_NOTIFICATIONS" />
            </BasicName>
        );
    }

    if (currentRoute === 'suite-refer-a-friend') {
        return (
            <BasicName>
                <Translation id="TR_REFER_A_FRIEND" />
            </BasicName>
        );
    }

    if (currentRoute === 'apps-embedding-index') {
        return (
            <BasicName>
                <Translation id="TR_APPS_EMBEDDING" />
            </BasicName>
        );
    }

    if (selectedAccount && isAccountTabPage) {
        return (
            <AccountName
                key={selectedAccount.key}
                selectedAccount={selectedAccount}
                isAddressShown={isAccountAddressInHeader({
                    routeName: currentRoute,
                    isAssetFirstHome: isHomeTableActive,
                    isAccountFailed: selectedAccount.failed === true,
                })}
            />
        );
    }

    if (selectedAccount) {
        return <AccountSubpageName key={selectedAccount.key} selectedAccount={selectedAccount} />;
    }

    // The page is the Home the home-asset table makes of it, and the Dashboard it is otherwise:
    // the name follows what the experiment put on the page.
    return (
        <BasicName>
            <Translation id={isHomeTableActive ? 'TR_HOME' : 'TR_DASHBOARD'} />
        </BasicName>
    );
};
