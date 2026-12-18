import { useSelector } from 'react-redux';

import { type TokenAddress } from '@suite-common/tokens';
import { getNetwork } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccountNetworkSymbol } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { BannerInline, Text, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import {
    TokenIcon,
    TokenSymbol,
    type TokensRootState,
    selectAccountTokenSymbol,
} from '@suite-native/tokens';

import { AddressReviewSheetSection } from './AddressReviewSheetSection';

export const TokenOfNetworkAlertBody = ({
    accountKey,
    tokenContract,
}: {
    accountKey: AccountKey;
    tokenContract?: TokenAddress;
}) => {
    const tokenSymbol = useSelector((state: TokensRootState) =>
        selectAccountTokenSymbol(state, accountKey, tokenContract),
    );
    const symbol = useSelector((state: AccountsRootState) =>
        selectAccountNetworkSymbol(state, accountKey),
    );

    if (!tokenContract || !symbol) return null;

    const networkName = getNetwork(symbol).name;

    return (
        <VStack spacing="sp24">
            <TokenIcon
                networkSymbol={symbol}
                contractAddress={tokenContract}
                size="extraLarge"
                showNetworkIcon
            />
            <Text variant="headline-sm">
                <Translation
                    id="moduleSend.outputs.tokenOfNetworkSheet.title"
                    values={{
                        tokenSymbol:
                            tokenSymbol === null ? null : (
                                <TokenSymbol
                                    networkSymbol={symbol}
                                    contractAddress={tokenContract}
                                    variant="headline-sm"
                                />
                            ),
                        networkName,
                    }}
                />
            </Text>
            <AddressReviewSheetSection
                title={
                    <Translation id="moduleSend.outputs.tokenOfNetworkSheet.body.self.subtitle" />
                }
                content={
                    <Translation
                        id="moduleSend.outputs.tokenOfNetworkSheet.body.self.text"
                        values={{ networkName }}
                    />
                }
            />
            <AddressReviewSheetSection
                title={
                    <Translation id="moduleSend.outputs.tokenOfNetworkSheet.body.outside.subtitle" />
                }
                content={
                    <Translation
                        id="moduleSend.outputs.tokenOfNetworkSheet.body.outside.text"
                        values={{ networkName }}
                    />
                }
            />
            <BannerInline
                title={<Translation id="moduleSend.outputs.tokenOfNetworkSheet.warning" />}
                intent="warning"
            />
        </VStack>
    );
};
