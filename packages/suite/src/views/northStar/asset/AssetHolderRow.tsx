import { AssetFiatValue, AssetValue } from '@suite/assets';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { asAmountUnit } from '@suite-common/wallet-utils';
import { Column, GhostContainer, Row, Text } from '@trezor/components';
import { BigNumber } from '@trezor/utils';

import { type AssetHolder } from './assetPageUtils';
import { MultichainAccountTile } from '../common/MultichainAccountTile';

type AssetHolderRowProps = {
    holder: AssetHolder;
    /** The account's part of the whole balance, between 0 and 1. */
    share?: BigNumber;
    onClick: () => void;
};

/** An account that holds the asset, with its amount and value. Opens the asset in that account. */
export const AssetHolderRow = ({
    holder: { account, asset },
    share,
    onClick,
}: AssetHolderRowProps) => (
    <GhostContainer
        width="100%"
        borderRadius={10}
        padding={{ vertical: 12, horizontal: 8 }}
        onClick={onClick}
        data-testid={`@north-star/asset-page/holder/${account.number}`}
    >
        <Row gap={12} justifyContent="space-between">
            <Row gap={12} minWidth={0}>
                <MultichainAccountTile icon={account.icon} colour={account.colour} />
                <Column alignItems="flex-start" minWidth={0}>
                    <Text typographyStyle="body-md-strong" ellipsisLineCount={1}>
                        {account.name}
                    </Text>
                    {share !== undefined && (
                        <Text typographyStyle="body-sm" color="contentSecondary">
                            {share.times(100).toFixed(0)}%
                        </Text>
                    )}
                </Column>
            </Row>
            <Column alignItems="flex-end">
                <Text typographyStyle="body-md">
                    {asset.fiatValue === undefined ? (
                        '–'
                    ) : (
                        <AssetFiatValue amount={asBaseCurrencyAmount(asset.fiatValue)} />
                    )}
                </Text>
                <Text typographyStyle="body-sm" color="contentSecondary">
                    <AssetValue
                        amount={asAmountUnit(new BigNumber(asset.amount))}
                        networkSymbol={asset.networkSymbol}
                        contractAddress={asset.contractAddress}
                        isCompact
                    />
                </Text>
            </Column>
        </Row>
    </GhostContainer>
);
