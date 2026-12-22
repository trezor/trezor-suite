import { Keyboard } from 'react-native';
import { useSelector } from 'react-redux';

import { type Network } from '@suite-common/wallet-config';
import {
    type BlockchainRootState,
    selectBlockchainUrlBySymbol,
    selectNetworkBlockchainInfo,
} from '@suite-common/wallet-core';
import {
    BottomSheetModal,
    Text,
    ToolbarIconButton,
    VStack,
    useBottomSheetModal,
} from '@suite-native/atoms';
import { Translation, type TxKeyPath, useTranslate } from '@suite-native/intl';

type ConnectionInfoButtonProps = {
    network: Network;
};

type InfoLineProps = {
    title: TxKeyPath;
    value?: string | number;
};

const InfoLine = ({ title, value }: InfoLineProps) => (
    <VStack spacing="sp2">
        <Text color="contentSecondary">
            <Translation id={title} />
        </Text>
        <Text>{value}</Text>
    </VStack>
);

export const ConnectionInfoButton = ({ network }: ConnectionInfoButtonProps) => {
    const { bottomSheetRef, openModal } = useBottomSheetModal();
    const { translate } = useTranslate();

    const { connected, blockHash, blockHeight, version } = useSelector(
        (state: BlockchainRootState) => selectNetworkBlockchainInfo(state, network.symbol),
    );
    const url = useSelector((state: BlockchainRootState) =>
        selectBlockchainUrlBySymbol(state, network.symbol),
    );

    const openBottomSheet = () => {
        Keyboard.dismiss();
        openModal();
    };

    return (
        <>
            <ToolbarIconButton
                iconName="info"
                accessibilityLabel={translate(
                    'moduleSettings.networkBackends.connectionInfo.title',
                )}
                onPress={openBottomSheet}
            />
            <BottomSheetModal
                ref={bottomSheetRef}
                title={<Translation id="moduleSettings.networkBackends.connectionInfo.title" />}
                isCloseDisplayed
            >
                <VStack marginHorizontal="sp8" spacing="sp16">
                    {connected ? (
                        <>
                            <InfoLine
                                title="moduleSettings.networkBackends.connectionInfo.connectedTo"
                                value={url}
                            />
                            <InfoLine
                                title="moduleSettings.networkBackends.connectionInfo.blockHash"
                                value={blockHash}
                            />
                            <InfoLine
                                title="moduleSettings.networkBackends.connectionInfo.blockHeight"
                                value={blockHeight}
                            />
                            <InfoLine
                                title="moduleSettings.networkBackends.connectionInfo.backendVersion"
                                value={version}
                            />
                        </>
                    ) : (
                        <Text>
                            <Translation
                                id="moduleSettings.networkBackends.connectionInfo.disconnected"
                                values={{ networkName: network.name }}
                            />
                        </Text>
                    )}
                </VStack>
            </BottomSheetModal>
        </>
    );
};
