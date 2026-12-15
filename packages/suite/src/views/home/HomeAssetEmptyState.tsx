import { type ReactNode } from 'react';

import { type DeviceKey } from '@suite-common/suite-types';
import { Card, Column } from '@trezor/components';
import { exhaustive } from '@trezor/type-utils';

import { HomeAssetDiscoveryException } from './HomeAssetDiscoveryException';
import { type HomeAssetEmptyStateKind } from './homeAssetEmptyStateKind';
import { EmptyWallet } from '../dashboard/PortfolioCard/EmptyWallet';
import { EmptyWalletSkeleton } from '../dashboard/PortfolioCard/EmptyWalletSkeleton';

const EMPTY_STATE_MIN_HEIGHT = 329;

type HomeAssetEmptyStateProps = {
    deviceKey: DeviceKey | undefined;
    kind: HomeAssetEmptyStateKind;
};

export const HomeAssetEmptyState = ({ deviceKey, kind }: HomeAssetEmptyStateProps) => {
    const getContent = (): ReactNode => {
        switch (kind) {
            case 'noNetworkEnabled':
                return <HomeAssetDiscoveryException type="discovery-empty" deviceKey={deviceKey} />;
            case 'discoveryFailed':
            case 'passphraseCancelled':
                return (
                    <HomeAssetDiscoveryException type="discovery-failed" deviceKey={deviceKey} />
                );
            case 'deviceUnavailable':
                return (
                    <HomeAssetDiscoveryException type="device-unavailable" deviceKey={deviceKey} />
                );
            case 'loading':
                return <EmptyWalletSkeleton />;
            case 'emptyWallet':
                return <EmptyWallet deviceKey={deviceKey} />;
            default:
                return exhaustive(kind);
        }
    };

    return (
        <Card paddingType="none" data-testid="@dashboard/home-asset/empty-state">
            <Column justifyContent="center" minHeight={EMPTY_STATE_MIN_HEIGHT} padding={24}>
                {getContent()}
            </Column>
        </Card>
    );
};
