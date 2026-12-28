import { type RefObject } from 'react';

import { AssetPickerEmpty, AssetPickerList } from '@suite/assets';
import { useDevice } from '@suite/device';
import { Translation, type TranslationKey } from '@suite/intl';
import {
    type GlobalReceiveAssetCatalogStatus,
    type GlobalReceiveAssetSections,
} from '@suite-common/receive';
import { type TradingAssetOption } from '@suite-common/trading';
import { Button, Column, Link, Paragraph, Row, Skeleton } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useDiscovery } from '#src/hooks/suite/useDiscovery';

import { GLOBAL_RECEIVE_LIST_HEIGHT, GLOBAL_RECEIVE_LIST_MIN_HEIGHT } from '../constants';
import { buildGlobalReceiveSections } from './buildGlobalReceiveSections';

const getAssetDisabledMessage = (
    isDeviceConnected: boolean | undefined,
    isDiscoveryRunning: boolean,
): TranslationKey | undefined => {
    if (isDeviceConnected === false) {
        return 'TR_TO_ADD_NEW_ACCOUNT_PLEASE_CONNECT';
    }

    if (isDiscoveryRunning) {
        return 'TR_TO_ADD_NEW_ACCOUNT_WAIT_FOR_DISCOVERY';
    }
};

const ItemSkeleton = () => (
    <Row gap={12}>
        <Skeleton type="circle" size={40} animate />
        <Column gap={6}>
            <Skeleton type="rectangle" width={200} height={15} animate />
            <Skeleton type="rectangle" width={150} height={10} animate />
        </Column>
        <Column gap={6} alignItems="flex-end" margin={{ left: 'auto' }}>
            <Skeleton type="rectangle" width={60} height={15} animate />
            <Skeleton type="rectangle" width={40} height={10} animate />
        </Column>
    </Row>
);

type GlobalReceiveAssetsTabProps = Omit<GlobalReceiveAssetSections, 'hasMoreOtherAssets'> & {
    catalogStatus: GlobalReceiveAssetCatalogStatus;
    isNetworkDisabled: (networkSymbol: NetworkSymbol) => boolean;
    listRef: RefObject<HTMLDivElement | null>;
    onAssetClick: (asset: TradingAssetOption) => void;
    onRetry: () => void;
    onViewAccountsClick: () => void;
};

export const GlobalReceiveAssetsTab = ({
    myAssets,
    otherAssets,
    catalogStatus,
    isNetworkDisabled,
    listRef,
    onAssetClick,
    onRetry,
    onViewAccountsClick,
}: GlobalReceiveAssetsTabProps) => {
    const { device } = useDevice();
    const { isDiscoveryRunning } = useDiscovery();

    if (catalogStatus === 'loading') {
        return (
            <Column padding={16} gap={24}>
                {Array.from({ length: 10 }).map((_, index) => (
                    <ItemSkeleton key={index} />
                ))}
            </Column>
        );
    }

    if (catalogStatus === 'error') {
        return (
            <Column alignItems="center" gap={16} padding={{ vertical: 48 }}>
                <Paragraph typographyStyle="body-sm">
                    <Translation id="TR_DASHBOARD_ASSETS_ERROR" />
                </Paragraph>
                <Button intent="neutral" priority="secondary" onClick={onRetry}>
                    <Translation id="TR_RETRY" />
                </Button>
            </Column>
        );
    }

    const disabledMessage = getAssetDisabledMessage(device?.connected, isDiscoveryRunning);
    const sections = buildGlobalReceiveSections({
        myAssets,
        otherAssets,
        isNetworkDisabled,
        disabledTooltip: disabledMessage && <Translation id={disabledMessage} />,
    });

    return (
        <AssetPickerList
            sections={sections}
            onSelect={onAssetClick}
            ref={listRef}
            height={GLOBAL_RECEIVE_LIST_HEIGHT}
            minHeight={GLOBAL_RECEIVE_LIST_MIN_HEIGHT}
            emptyState={
                <AssetPickerEmpty
                    heading={<Translation id="TR_GLOBAL_RECEIVE_NO_RESULTS" />}
                    description={
                        <Translation id="TR_GLOBAL_RECEIVE_NO_ASSETS_RESULTS_DESCRIPTION" />
                    }
                    action={
                        <Link onClick={onViewAccountsClick}>
                            <Translation id="TR_GLOBAL_RECEIVE_VIEW_ACCOUNTS" />
                        </Link>
                    }
                />
            }
        />
    );
};
