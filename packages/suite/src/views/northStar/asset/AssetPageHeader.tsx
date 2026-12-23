import { AssetIcon, AssetName, AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { Button, Column, Row, Text, TextButton } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

type AssetPageHeaderProps = {
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    /** Named when the page is about the asset in one account. */
    accountName?: string;
    onAccountClick?: () => void;
    /** Left out when there is no single account whose asset the details would describe. */
    onDetailsClick?: () => void;
};

/** Logo and name, then "{symbol} · {network} · in {account}", with Asset details on the right. */
export const AssetPageHeader = ({
    networkSymbol,
    contractAddress,
    accountName,
    onAccountClick,
    onDetailsClick,
}: AssetPageHeaderProps) => (
    <Row justifyContent="space-between" gap={16} alignItems="flex-start">
        <Row gap={16} minWidth={0}>
            <AssetIcon
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                size={48}
                showNetworkIcon={contractAddress !== undefined}
            />
            <Column alignItems="flex-start" minWidth={0}>
                <Text
                    as="h1"
                    typographyStyle="headline-sm"
                    margin={{ top: 0, bottom: 0 }}
                    ellipsisLineCount={1}
                >
                    <AssetName networkSymbol={networkSymbol} contractAddress={contractAddress} />
                </Text>
                <Row gap={4} flexWrap="wrap">
                    <Text typographyStyle="body-sm" color="contentSecondary">
                        <AssetSymbol
                            networkSymbol={networkSymbol}
                            contractAddress={contractAddress}
                        />
                        {' · '}
                        {getNetwork(networkSymbol).name}
                        {accountName !== undefined && ' · '}
                    </Text>
                    {accountName !== undefined && (
                        <Translation
                            id="TR_NS_ASSET_SUBLINE_IN"
                            values={{
                                account: (
                                    <TextButton
                                        size="small"
                                        onClick={onAccountClick}
                                        data-testid="@north-star/asset-page/account-link"
                                    >
                                        {accountName}
                                    </TextButton>
                                ),
                            }}
                        />
                    )}
                </Row>
            </Column>
        </Row>
        {onDetailsClick !== undefined && (
            <Button
                size="small"
                intent="neutral"
                priority="secondary"
                onClick={onDetailsClick}
                data-testid="@north-star/asset-page/details"
            >
                <Translation id="TR_NS_ASSET_DETAILS" />
            </Button>
        )}
    </Row>
);
