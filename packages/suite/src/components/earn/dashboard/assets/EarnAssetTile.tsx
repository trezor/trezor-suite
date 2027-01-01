import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { type EarnAsset } from '@suite-common/earn';
import { Button, Card, Column, Row, Text, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { TokenIcon } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { EarnAssetEstimate } from './EarnAssetEstimate';
import { EarnRateHeadline } from './EarnRateHeadline';
import { useStartEarning } from './useStartEarning';

type EarnAssetTileProps = {
    asset: EarnAsset;
};

export const EarnAssetTile = ({ asset }: EarnAssetTileProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { bestOpportunity, contractAddress, name, networkSymbol, opportunities, symbol } = asset;
    const hasOptions = opportunities.length > 1;
    const { start, isDisabled, accountModal } = useStartEarning(asset, bestOpportunity);

    const exploreOptions = () =>
        dispatch(
            gotoThunk({
                routeName: 'earn-asset',
                params: {
                    symbol: networkSymbol,
                    ...(contractAddress === null ? {} : { contractAddress }),
                },
            }),
        );

    return (
        <Card data-testid={`@earn/asset/${asset.key}`}>
            <Column gap={16} height="100%" justifyContent="space-between" alignItems="stretch">
                <Row justifyContent="space-between" alignItems="center" gap={8} minHeight={48}>
                    <Row gap={12} minWidth={0}>
                        <TokenIcon
                            networkSymbol={networkSymbol}
                            contractAddress={contractAddress}
                            placeholder={symbol}
                            size={40}
                            isBordered={false}
                            isTransparent
                        />
                        <Column alignItems="flex-start" minWidth={0}>
                            <Text typographyStyle="body-md-strong" ellipsisLineCount={1}>
                                {name}
                            </Text>
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                {symbol}
                            </Text>
                        </Column>
                    </Row>
                    <EarnRateHeadline
                        rate={bestOpportunity.rate}
                        rateKind={bestOpportunity.rateKind}
                        isUpTo={hasOptions}
                    />
                </Row>

                <Row justifyContent="flex-end" alignItems="flex-end" gap={8} minHeight={48}>
                    <Column gap={8} flex="1" alignItems="flex-start">
                        {hasOptions && (
                            <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                                <Translation
                                    id="TR_EARN_ASSET_WAYS_TO_EARN"
                                    values={{ count: opportunities.length }}
                                />
                            </Text>
                        )}
                        <EarnAssetEstimate asset={asset} />
                    </Column>

                    {hasOptions ? (
                        <Button
                            size="small"
                            intent="neutral"
                            priority="secondary"
                            onClick={exploreOptions}
                            data-testid={`@earn/asset/${asset.key}/explore`}
                        >
                            <Translation id="TR_EARN_ASSET_EXPLORE_OPTIONS" />
                        </Button>
                    ) : (
                        <Tooltip
                            isActive={isDisabled}
                            content={<Translation id="TR_TO_ADD_NEW_ACCOUNT_PLEASE_CONNECT" />}
                        >
                            <Button
                                size="small"
                                intent="neutral"
                                priority="secondary"
                                isDisabled={isDisabled}
                                onClick={start}
                                data-testid={`@earn/asset/${asset.key}/start`}
                            >
                                <Translation id="TR_EARN_ASSET_START_EARNING" />
                            </Button>
                        </Tooltip>
                    )}
                </Row>
            </Column>
            {accountModal}
        </Card>
    );
};
