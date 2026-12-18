import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type TradingAssetOption } from '@suite-common/trading';
import { type Account } from '@suite-common/wallet-types';
import { Column, H4, Modal, Paragraph, Spinner } from '@trezor/components';

import { GlobalSendReceiveAssetDescription } from '../../components/GlobalSendReceiveAssetDescription';
import { GLOBAL_RECEIVE_MODAL_HEIGHT } from '../constants';
import { useGlobalReceiveNetworkSetup } from '../hooks/useGlobalReceiveNetworkSetup';

type GlobalReceiveNetworkSetupStepProps = {
    heading: ReactNode;
    asset: TradingAssetOption | undefined;
    assetAccounts: Account[];
    wasAssetNetworkInactive: boolean;
    onAccountSelectionRequired: () => void;
    onMissingAccount?: () => void;
    onBack?: () => void;
    onCancel: () => void;
    onSetupFailure: () => void;
    onSubmit: (account: Account) => void;
};

export const GlobalReceiveNetworkSetupStep = ({
    heading,
    asset,
    assetAccounts,
    wasAssetNetworkInactive,
    onAccountSelectionRequired,
    onMissingAccount,
    onBack,
    onCancel,
    onSetupFailure,
    onSubmit,
}: GlobalReceiveNetworkSetupStepProps) => {
    useGlobalReceiveNetworkSetup({
        selectedAsset: asset,
        selectedAssetAccounts: assetAccounts,
        wasSelectedAssetNetworkInactive: wasAssetNetworkInactive,
        onAccountSelectionRequired,
        onMissingAccount,
        onSetupFailure,
        submitSelection: onSubmit,
    });

    return (
        <Modal
            width={600}
            heading={heading}
            description={<GlobalSendReceiveAssetDescription asset={asset} />}
            onBackClick={onBack}
            onCancel={onCancel}
            maxHeight={GLOBAL_RECEIVE_MODAL_HEIGHT}
            data-testid="@global-receive/modal"
        >
            <Column alignItems="center" gap={16} padding={{ vertical: 24 }}>
                <Spinner size={48} />
                <Column alignItems="center">
                    <H4 typographyStyle="body-sm">
                        <Translation id="TR_GLOBAL_RECEIVE_GETTING_ACCOUNT_READY" />
                    </H4>
                    <Paragraph
                        typographyStyle="body-sm"
                        align="center"
                        intent="neutral"
                        priority="secondary"
                    >
                        <Translation
                            id="TR_GLOBAL_RECEIVE_SETUP_DESCRIPTION"
                            values={{ network: asset?.networkName ?? '' }}
                        />
                    </Paragraph>
                </Column>
            </Column>
        </Modal>
    );
};
