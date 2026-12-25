import { useState } from 'react';

import { getNetwork } from '@suite-common/wallet-config';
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
    onConfirm: () => void;
};

export const EarnConsentsDelegatingCard = ({
    symbol,
    onConfirm,
}: EarnConsentsDelegatingCardProps) => {
    const [hasAgreed, setHasAgreed] = useState(false);
    const itemsTranslationKey = getNetwork(symbol).networkType === 'solana' ? 'sol' : 'eth';
    const displaySymbol = <AssetSymbol networkSymbol={symbol} variant="body-sm-strong" />;

    return (
        <Card>
            <VStack spacing="sp24">
                <Text variant="body-md">
                    <Translation id="earn.stakingConsentsScreen.maintained" />
                </Text>
                <IconList iconIntent="info" textVariant="body-sm-strong">
                    {itemsTranslationKey === 'eth' && (
                        <IconListTextItem icon="everstakeLogo">
                            <Translation
                                id="earn.stakingConsentsScreen.delegatingCard.eth.benefits"
                                values={{ displaySymbol }}
                            />
                        </IconListTextItem>
                    )}
                    <IconListTextItem
                        icon={itemsTranslationKey === 'eth' ? 'lock' : 'everstakeLogo'}
                    >
                        <Translation
                            id={`earn.stakingConsentsScreen.delegatingCard.${itemsTranslationKey}.firstItem`}
                            values={{ displaySymbol }}
                        />
                    </IconListTextItem>
                    <IconListTextItem
                        icon={itemsTranslationKey === 'eth' ? 'shieldWarning' : 'lock'}
                    >
                        <Translation
                            id={`earn.stakingConsentsScreen.delegatingCard.${itemsTranslationKey}.secondItem`}
                            values={{ displaySymbol }}
                        />
                    </IconListTextItem>
                </IconList>
                <HStack spacing="sp12" alignItems="center">
                    <CheckBox
                        isChecked={hasAgreed}
                        onChange={setHasAgreed}
                        testID="@earn/consent/checkbox"
                    />
                    <Box flex={1}>
                        <Text onPress={() => setHasAgreed(!hasAgreed)}>
                            <Translation id="earn.stakingConsentsScreen.acknowledge" />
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
