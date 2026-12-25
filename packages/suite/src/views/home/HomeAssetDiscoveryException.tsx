import {
    selectAllFailedAccountsToList,
    selectDiscoveryForSelectedDevice,
} from '@suite-common/wallet-core';

import { useSelector } from '#src/hooks/suite/useSelector';
import { type DiscoveryStatusType } from '#src/types/wallet/wallet';

import { PortfolioCardException } from '../dashboard/PortfolioCard/PortfolioCardException';

type HomeAssetDiscoveryExceptionProps = {
    type: Extract<DiscoveryStatusType, { status: 'exception' }>['type'];
};

export const HomeAssetDiscoveryException = ({ type }: HomeAssetDiscoveryExceptionProps) => {
    const discovery = useSelector(selectDiscoveryForSelectedDevice);
    const failedAccounts = useSelector(selectAllFailedAccountsToList);

    return (
        <PortfolioCardException
            exception={{ status: 'exception', type }}
            discovery={discovery}
            failed={failedAccounts}
        />
    );
};
