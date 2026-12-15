import { selectFullSelectedAccount } from '@suite/account';
import { type DeviceKey } from '@suite-common/suite-types';
import { AccountAssetOverview, useSelector } from '@trezor/suite';

type SelectedAccountAssetOverviewProps = {
    deviceKey: DeviceKey | undefined;
};

/** The asset-first overview of the selected account, once it is loaded. */
export const SelectedAccountAssetOverview = ({ deviceKey }: SelectedAccountAssetOverviewProps) => {
    const selectedAccount = useSelector(selectFullSelectedAccount);

    return selectedAccount.status === 'loaded' ? (
        <AccountAssetOverview accountKey={selectedAccount.account.key} deviceKey={deviceKey} />
    ) : null;
};
