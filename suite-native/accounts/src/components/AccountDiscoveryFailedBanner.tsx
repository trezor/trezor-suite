import { useSelector } from 'react-redux';

import { type AccountKey } from '@suite-common/wallet-types';
import { Translation } from '@suite-native/intl';

import { DiscoveryFailedBanner } from './DiscoveryFailedBanner';
import { type NativeAccountsRootState, selectIsAccountDiscoveryFailed } from '../selectors';

type AccountDiscoveryFailedBannerProps = {
    accountKey: AccountKey;
};

export const AccountDiscoveryFailedBanner = ({ accountKey }: AccountDiscoveryFailedBannerProps) => {
    const isDiscoveryFailed = useSelector((state: NativeAccountsRootState) =>
        selectIsAccountDiscoveryFailed(state, accountKey),
    );

    if (!isDiscoveryFailed) {
        return null;
    }

    return (
        <DiscoveryFailedBanner
            title={<Translation id="moduleAccountManagement.discoveryFailedBanner.title" />}
            description={
                <Translation id="moduleAccountManagement.discoveryFailedBanner.description" />
            }
        />
    );
};
