import { shallowEqual, useSelector } from 'react-redux';

import { HiddenPlaceholder } from '@suite/discreet-mode';
import { Translation } from '@suite/intl';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import { type TokenAddress } from '@suite-common/tokens';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { Badge, Box, Icon, Link, Row, Text, TextButton } from '@trezor/components';
import {
    ArrowUpRightIcon,
    CaretDownIcon,
    CaretRightIcon,
    EyeIcon,
    EyeSlashIcon,
} from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { NetworkIcon } from '@trezor/product-components';

import { NFT_ROW_PADDING } from './NftItemRow';
import { NftUrlBlur } from './NftUrlBlur';
import {
    type NftState,
    selectNftCollection,
    selectNftCollectionExplorerUrl,
} from '../nftSelectors';

type NftCollectionVisibility = {
    symbol: NetworkSymbol;
    contractAddress: TokenAddress;
    isShown: boolean;
};

export type ChangeNftCollectionVisibility = (visibility: NftCollectionVisibility) => void;

type NftRowProps = {
    assetKey: WalletAssetKey;
    isHidden: boolean;
    accountKey?: AccountKey;
    isOpen: boolean;
    onToggle: (assetKey: WalletAssetKey) => void;
    onVisibilityChange: ChangeNftCollectionVisibility;
};

export const NftRow = ({
    assetKey,
    isHidden,
    accountKey,
    isOpen,
    onToggle,
    onVisibilityChange,
}: NftRowProps) => {
    const collection = useSelector(
        (state: NftState) =>
            selectNftCollection(
                state,
                assetKey,
                isHidden,
                accountKey,
                selectSelectedDeviceKey(state),
            ),
        shallowEqual,
    );
    const explorerUrl = useSelector((state: NftState) =>
        selectNftCollectionExplorerUrl(
            state,
            assetKey,
            isHidden,
            accountKey,
            selectSelectedDeviceKey(state),
        ),
    );
    const { NetworkNameFormatter } = useFormatters();

    if (collection === undefined) {
        return null;
    }

    const { name, symbol, itemCount, hasListedItems } = collection;

    return (
        <Box
            onClick={hasListedItems ? () => onToggle(assetKey) : undefined}
            cursor={hasListedItems ? 'pointer' : 'default'}
            backgroundColorOnHover={hasListedItems ? 'elementFillGhostHovered' : undefined}
            data-testid={`@dashboard/home-asset-nft/${assetKey}`}
        >
            <Row
                justifyContent="space-between"
                alignItems="center"
                gap={16}
                padding={NFT_ROW_PADDING}
            >
                <Row gap={8} alignItems="center" flex="1" minWidth={0}>
                    {hasListedItems && (
                        <Icon
                            as={isOpen ? CaretDownIcon : CaretRightIcon}
                            size={16}
                            intent="neutral"
                            priority="secondary"
                        />
                    )}
                    <Text typographyStyle="body-md" ellipsisLineCount={1} minWidth={0}>
                        <NftUrlBlur text={name} />
                    </Text>
                    <Text
                        typographyStyle="body-sm"
                        intent="neutral"
                        priority="secondary"
                        textWrap="nowrap"
                    >
                        <HiddenPlaceholder>
                            <Translation
                                id="TR_HOME_ASSET_NFT_ITEMS"
                                values={{ count: itemCount }}
                            />
                        </HiddenPlaceholder>
                    </Text>
                </Row>
                <Row gap={8} alignItems="center">
                    <Badge size="small">
                        <Row gap={6}>
                            <NetworkIcon networkSymbol={symbol} size={16} />
                            <NetworkNameFormatter value={symbol} />
                        </Row>
                    </Badge>
                    {explorerUrl !== undefined && (
                        <Link
                            href={explorerUrl}
                            onClick={event => event.stopPropagation()}
                            data-testid={`@dashboard/home-asset-nft/${assetKey}/explorer`}
                        >
                            <Icon
                                as={ArrowUpRightIcon}
                                size={16}
                                intent="neutral"
                                priority="secondary"
                            />
                        </Link>
                    )}
                    <TextButton
                        size="small"
                        intent="neutral"
                        priority="secondary"
                        iconLeft={isHidden ? EyeIcon : EyeSlashIcon}
                        data-testid={`@dashboard/home-asset-nft/${assetKey}/${isHidden ? 'show' : 'hide'}`}
                        onClick={event => {
                            event.stopPropagation();
                            onVisibilityChange({
                                symbol,
                                contractAddress: collection.contractAddress,
                                isShown: isHidden,
                            });
                        }}
                    >
                        <Translation id={isHidden ? 'TR_UNHIDE' : 'TR_HIDE_COLLECTION'} />
                    </TextButton>
                </Row>
            </Row>
        </Box>
    );
};
