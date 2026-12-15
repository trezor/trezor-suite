import { type DeviceKey } from '@suite-common/suite-types';
import { type Network } from '@suite-common/wallet-config';
import { selectVisibleNonEmptyDeviceAccountsByNetworkSymbol } from '@suite-common/wallet-core';
import { Column, Note, Skeleton } from '@trezor/components';
import { WalletIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';

type AssetCoinNameProps = {
    deviceKey: DeviceKey | undefined;
    network: Network;
};

export const AssetCoinName = ({ deviceKey, network }: AssetCoinNameProps) => {
    const { symbol, name } = network;
    const selectedAccounts = useSelector(state =>
        selectVisibleNonEmptyDeviceAccountsByNetworkSymbol(state, symbol, deviceKey),
    );

    return (
        <Column gap={2}>
            <span data-testid="@dashboard/asset/name">{name}</span>
            <Note icon={WalletIcon}>{selectedAccounts.length}</Note>
        </Column>
    );
};

type AssetCoinNameSkeletonProps = {
    animate?: boolean;
};

export const AssetCoinNameSkeleton = ({ animate }: AssetCoinNameSkeletonProps) => (
    <Column gap={2}>
        <Skeleton animate={animate} width={100} />
        <Skeleton animate={animate} width={60} />
    </Column>
);
