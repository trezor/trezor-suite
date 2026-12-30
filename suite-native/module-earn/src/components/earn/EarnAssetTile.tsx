import { type EarnAsset } from '@suite-common/earn';
import { Box, Button, Card, HStack, PressableOpacity, Text, VStack } from '@suite-native/atoms';
import { TokenIcon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';

import { EarnRateHeadline } from './EarnRateHeadline';

type EarnAssetTileProps = {
    asset: EarnAsset;
    onPress: (asset: EarnAsset) => void;
};

export const EarnAssetTile = ({ asset, onPress }: EarnAssetTileProps) => {
    const { bestOpportunity, contractAddress, key, name, networkSymbol, opportunities, symbol } =
        asset;
    const hasOptions = opportunities.length > 1;
    const onTilePress = () => onPress(asset);

    return (
        <Box flex={1}>
            <PressableOpacity onPress={onTilePress} testID={`@earn/asset/${key}`}>
                <Card borderColor="borderNeutral">
                    <VStack spacing="sp12">
                        <HStack spacing="sp12" alignItems="center">
                            <TokenIcon
                                networkSymbol={networkSymbol}
                                tokenSymbol={contractAddress === null ? networkSymbol : symbol}
                                contractAddress={contractAddress ?? undefined}
                                size="small"
                            />
                            <Box flex={1}>
                                <Text variant="body-md-strong" numberOfLines={1}>
                                    {name}
                                </Text>
                                <Text variant="body-sm" color="contentSecondary">
                                    {symbol}
                                </Text>
                            </Box>
                        </HStack>

                        <VStack spacing="sp4">
                            <Text variant="body-sm" color="contentSecondary">
                                <Translation
                                    id="earn.earnScreen.assets.waysToEarn"
                                    values={{ count: opportunities.length }}
                                />
                            </Text>
                            <EarnRateHeadline
                                rate={bestOpportunity.rate}
                                rateKind={bestOpportunity.rateKind}
                                isUpTo={hasOptions}
                            />
                        </VStack>

                        <Button
                            size="small"
                            intent="brand"
                            priority="secondary"
                            onPress={onTilePress}
                            testID={`@earn/asset/${key}/${hasOptions ? 'explore' : 'start'}`}
                        >
                            <Translation
                                id={
                                    hasOptions
                                        ? 'earn.earnScreen.assets.exploreOptions'
                                        : 'earn.earnScreen.assets.startEarning'
                                }
                            />
                        </Button>
                    </VStack>
                </Card>
            </PressableOpacity>
        </Box>
    );
};
