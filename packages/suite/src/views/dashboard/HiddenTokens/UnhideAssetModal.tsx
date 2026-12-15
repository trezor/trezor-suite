import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    type HiddenTokenReason,
    selectWalletAssetContractAddress,
    selectWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    DefinitionType,
    TokenManagementAction,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { H3, Modal, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type UnhideAssetModalProps = {
    assetKey: WalletAssetKey;
    reason: HiddenTokenReason;
    onCancel: () => void;
};

export const UnhideAssetModal = ({ assetKey, reason, onCancel }: UnhideAssetModalProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { dispatch } = useServices(injectDispatch);
    const networkSymbol = useSelector(state =>
        selectWalletAssetNetworkSymbol(state, assetKey, true, selectedDeviceKey),
    );
    const contractAddress = useSelector(state =>
        selectWalletAssetContractAddress(state, assetKey, true, selectedDeviceKey),
    );

    const handleUnhide = () => {
        if (networkSymbol !== undefined && contractAddress !== undefined) {
            dispatch(
                tokenDefinitionsActions.setTokenStatus({
                    symbol: networkSymbol,
                    contractAddress,
                    status: TokenManagementAction.SHOW,
                    type: DefinitionType.COIN,
                }),
            );
        }
        onCancel();
    };

    return (
        <Modal
            onCancel={onCancel}
            data-testid="@hidden-tokens/unhide"
            bottomContent={
                <>
                    <Modal.Button
                        onClick={handleUnhide}
                        data-testid="@hidden-tokens/unhide/confirm"
                    >
                        <Translation id="TR_HOME_ASSET_UNHIDE" />
                    </Modal.Button>
                    <Modal.Button
                        intent="neutral"
                        priority="secondary"
                        onClick={onCancel}
                        data-testid="@hidden-tokens/unhide/cancel"
                    >
                        <Translation id="TR_CANCEL" />
                    </Modal.Button>
                </>
            }
        >
            <H3>
                <Translation
                    id="TR_HOME_ASSET_UNHIDE_TITLE"
                    values={{
                        asset: networkSymbol && (
                            <AssetSymbol
                                networkSymbol={networkSymbol}
                                contractAddress={contractAddress}
                                isTruncated
                            />
                        ),
                    }}
                />
            </H3>
            <Paragraph intent="neutral" priority="secondary" margin={{ top: 8 }}>
                <Translation
                    id={
                        reason === 'unrecognized'
                            ? 'TR_HOME_ASSET_UNHIDE_UNRECOGNIZED_TEXT'
                            : 'TR_HOME_ASSET_UNHIDE_TEXT'
                    }
                />
            </Paragraph>
        </Modal>
    );
};
