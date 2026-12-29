import { useState } from 'react';

import { getNetworkType } from '@suite-common/wallet-config';
import { AssetSymbol } from '@suite-native/assets';
import {
    Box,
    Button,
    Card,
    CheckBox,
    HStack,
    IconList,
    IconListTextItem,
    Text,
    VStack,
} from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

type EarnConsentsDelegatingCardProps = {
    symbol: NetworkSymbol;
    providerName: string;
    onConfirm: () => void;
};

export const EarnConsentsDelegatingCard = ({
    symbol,
    providerName,
    onConfirm,
}: EarnConsentsDelegatingCardProps) => {
    const [hasAgreed, setHasAgreed] = useState(false);
    const networkType = getNetworkType(symbol);
    const displaySymbol = <AssetSymbol networkSymbol={symbol} variant="body-sm-strong" />;

    return (
        <Card>
            <VStack spacing="sp24">
                <Text variant="body-md">
                    <Translation
                        id="earn.stakingConsentsScreen.maintained"
                        values={{ providerName }}
                    />
                </Text>
                <IconList iconIntent="info" textVariant="body-sm-strong">
                    <IconListTextItem icon="file">
                        <Translation
                            id="earn.stakingConsentsScreen.delegatingCard.benefits"
                            values={{ displaySymbol }}
                        />
                    </IconListTextItem>
                    {networkType === 'ethereum' && (
                        <>
                            <IconListTextItem icon="lock">
                                <Translation
                                    id="earn.stakingConsentsScreen.delegatingCard.privateKeys"
                                    values={{ providerName }}
                                />
                            </IconListTextItem>
                            <IconListTextItem icon="shieldWarning">
                                <Translation
                                    id="earn.stakingConsentsScreen.delegatingCard.eth.smartContractRisks"
                                    values={{ displaySymbol, providerName }}
                                />
                            </IconListTextItem>
                        </>
                    )}
                    {networkType === 'solana' && (
                        <IconListTextItem icon="lock">
                            <Translation
                                id="earn.stakingConsentsScreen.delegatingCard.sol.delegateToValidator"
                                values={{ displaySymbol, providerName }}
                            />
                        </IconListTextItem>
                    )}
                </IconList>
                <HStack spacing="sp12" alignItems="center">
                    <CheckBox
                        isChecked={hasAgreed}
                        onChange={setHasAgreed}
                        testID="@earn/consent/checkbox"
                    />
                    <Box flex={1}>
                        <Text onPress={() => setHasAgreed(!hasAgreed)}>
                            <Translation
                                id="earn.stakingConsentsScreen.acknowledge"
                                values={{ providerName }}
                            />
                        </Text>
                    </Box>
                </HStack>
                <Button testID="@earn/consent/continue" isDisabled={!hasAgreed} onPress={onConfirm}>
                    <Translation id="generic.buttons.continue" />
                </Button>
            </VStack>
        </Card>
    );
};
