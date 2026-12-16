import { memo } from 'react';

import { HiddenPlaceholder, RedactNumericalValue } from '@suite/discreet-mode';
import { useTranslation } from '@suite/intl';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { Badge, IconCircle, Link, type Padding, Row, Text } from '@trezor/components';
import { PictureFrameIcon } from '@trezor/icons';

import { type NftItem } from '../nftSelectors';

export const NFT_ITEM_ICON_SIZE = 24;

export const NFT_ROW_PADDING = { vertical: 12, horizontal: 20 } satisfies Padding;

type NftItemRowProps = {
    assetKey: WalletAssetKey;
    item: NftItem;
};

export const NftItemRow = memo(
    ({ assetKey, item: { id, amount, explorerUrl } }: NftItemRowProps) => {
        const itemId = (
            <HiddenPlaceholder>
                #<RedactNumericalValue wholeValue value={id} />
            </HiddenPlaceholder>
        );

        return (
            <Row
                gap={12}
                alignItems="center"
                padding={NFT_ROW_PADDING}
                data-testid={`@dashboard/home-asset-nft-item/${assetKey}/${id}`}
            >
                <IconCircle icon={PictureFrameIcon} size={NFT_ITEM_ICON_SIZE} intent="neutral" />
                <Text
                    typographyStyle="body-sm"
                    intent="neutral"
                    priority="secondary"
                    ellipsisLineCount={1}
                    minWidth={0}
                >
                    {explorerUrl === undefined ? itemId : <Link href={explorerUrl}>{itemId}</Link>}
                </Text>
                <Badge size="small">
                    <HiddenPlaceholder>
                        <RedactNumericalValue value={amount} />×
                    </HiddenPlaceholder>
                </Badge>
            </Row>
        );
    },
);

NftItemRow.displayName = 'NftItemRow';

type NftMoreItemsRowProps = {
    count: number;
};

export const NftMoreItemsRow = ({ count }: NftMoreItemsRowProps) => {
    const { translationString } = useTranslation();

    return (
        <Row padding={NFT_ROW_PADDING}>
            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                <HiddenPlaceholder>
                    {translationString('TR_HOME_ASSET_NFT_MORE_ITEMS', { count })}
                </HiddenPlaceholder>
            </Text>
        </Row>
    );
};
