import { type DeviceKey } from '@suite-common/suite-types';
import { type SelectedAccountException } from '@suite-common/wallet-types';
import { Column, H2 } from '@trezor/components';

import { AccountNotEnabled } from './AccountNotEnabled';
import { AccountNotExists } from './AccountNotExists';
import { AccountNotLoaded } from './AccountNotLoaded';
import { DiscoveryEmpty } from './DiscoveryEmpty';
import { DiscoveryFailed } from './DiscoveryFailed';

const getExceptionPage = (
    loader: SelectedAccountException['loader'],
    network: SelectedAccountException['network'],
    deviceKey: DeviceKey | undefined,
) => {
    switch (loader) {
        case 'discovery-error':
            return <DiscoveryFailed />;
        case 'discovery-empty':
            return <DiscoveryEmpty />;
        case 'account-not-enabled':
            return <AccountNotEnabled network={network!} deviceKey={deviceKey} />;
        case 'account-not-loaded':
            return <AccountNotLoaded deviceKey={deviceKey} />;
        case 'account-not-exists':
            return <AccountNotExists />;
        // no default
    }
};

interface AccountExceptionProps {
    loader: SelectedAccountException['loader'];
    network: SelectedAccountException['network'];
    deviceKey: DeviceKey | undefined;
}

export const AccountException = ({ loader, network, deviceKey }: AccountExceptionProps) => {
    const page = getExceptionPage(loader, network, deviceKey);

    if (page) {
        return (
            <Column alignItems="center" height="100%">
                {page}
            </Column>
        );
    }

    return (
        <Column alignItems="center" height="100%">
            <H2 align="center">Exception {loader} not implemented</H2>
        </Column>
    );
};
