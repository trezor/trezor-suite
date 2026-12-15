import { type DeviceKey } from '@suite-common/suite-types';
import { selectAllAccountsToList, selectDiscovery } from '@suite-common/wallet-core';
import { isAccountFailed } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { type DiscoveryStatusType } from '#src/types/wallet/wallet';

import { PortfolioCardException } from '../dashboard/PortfolioCard/PortfolioCardException';

type HomeAssetDiscoveryExceptionProps = {
    type: Extract<DiscoveryStatusType, { status: 'exception' }>['type'];
    // Which networks failed and why. Left out next to the assets, where the message alone is enough.
    hasDetails?: boolean;
    deviceKey: DeviceKey | undefined;
};

export const HomeAssetDiscoveryException = ({
    type,
    hasDetails = true,
    deviceKey,
}: HomeAssetDiscoveryExceptionProps) => {
    const discovery = useSelector(state => selectDiscovery(state, deviceKey));
    const accounts = useSelector(state => selectAllAccountsToList(state, deviceKey));
    const failedAccounts = accounts.filter(isAccountFailed);

    return (
        <PortfolioCardException
            exception={{ status: 'exception', type }}
            discovery={hasDetails ? discovery : undefined}
            failed={hasDetails ? failedAccounts : []}
            deviceKey={deviceKey}
        />
    );
};
