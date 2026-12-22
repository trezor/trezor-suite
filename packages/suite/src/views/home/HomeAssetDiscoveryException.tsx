import {
    selectAllAccountsToList,
    selectDiscoveryForSelectedDevice,
} from '@suite-common/wallet-core';
import { isAccountFailed } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { type DiscoveryStatusType } from '#src/types/wallet/wallet';

import { PortfolioCardException } from '../dashboard/PortfolioCard/PortfolioCardException';

type HomeAssetDiscoveryExceptionProps = {
    type: Extract<DiscoveryStatusType, { status: 'exception' }>['type'];
};

export const HomeAssetDiscoveryException = ({ type }: HomeAssetDiscoveryExceptionProps) => {
    const discovery = useSelector(selectDiscoveryForSelectedDevice);
    const accounts = useSelector(selectAllAccountsToList);
    const failedAccounts = accounts.filter(isAccountFailed);

    return (
        <PortfolioCardException
            exception={{ status: 'exception', type }}
            discovery={discovery}
            failed={failedAccounts}
        />
    );
};
