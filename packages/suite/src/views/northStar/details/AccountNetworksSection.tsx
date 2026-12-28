import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { selectSelectedDevice } from '@suite-common/device';
import { Button, Column, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { PlusIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { AccountNetworkRow } from './AccountNetworkRow';
import { DetailsSection } from './DetailsSection';
import { type DetailsRootState, selectMultichainAccountNetworks } from './detailsSelectors';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';
import { northStarActions } from '../state/northStarSlice';
import { DeviceBlockNotice } from '../status/DeviceBlockNotice';
import { useDeviceBlock } from '../status/useDeviceBlock';

type AccountNetworksSectionProps = {
    multichainAccountId: MultichainAccountId;
};

export const AccountNetworksSection = ({ multichainAccountId }: AccountNetworksSectionProps) => {
    const networks = useSelector((state: DetailsRootState) =>
        selectMultichainAccountNetworks(state, multichainAccountId),
    );
    const selectedDevice = useSelector(selectSelectedDevice);
    const deviceBlock = useDeviceBlock();
    const { dispatch } = useServices(injectDispatch);

    // Suite's own flow adds the network account, so key derivation stays where it is today.
    const addNetwork = () => {
        if (selectedDevice !== undefined && deviceBlock === undefined) {
            dispatch(openModal({ type: 'add-account', device: selectedDevice }));
        }
    };

    return (
        <DetailsSection
            title={<Translation id="TR_NS_NETWORKS" />}
            action={
                <Button
                    size="small"
                    intent="neutral"
                    priority="secondary"
                    iconLeft={PlusIcon}
                    onClick={addNetwork}
                    isDisabled={selectedDevice === undefined || deviceBlock !== undefined}
                    data-testid="@north-star/account-details/add-network"
                >
                    <Translation id="TR_NS_ADD" />
                </Button>
            }
            data-testid="@north-star/account-details/networks"
        >
            <Paragraph typographyStyle="body-sm" color="contentSecondary">
                <Translation id="TR_NS_NETWORKS_DESCRIPTION" />
            </Paragraph>
            {/* Says why Add is switched off, so it is not a dead button. */}
            {deviceBlock !== undefined && <DeviceBlockNotice block={deviceBlock} tone="note" />}
            {networks.length === 0 ? (
                <Paragraph typographyStyle="body-sm" color="contentSecondary">
                    <Translation id="TR_NS_NO_NETWORKS" />
                </Paragraph>
            ) : (
                <Column alignItems="stretch">
                    {networks.map(network => (
                        <AccountNetworkRow
                            key={network.networkSymbol}
                            networkSymbol={network.networkSymbol}
                            fiatValue={network.fiatValue}
                            isHidden={network.isHidden}
                            hasFailed={network.hasFailed}
                            onClick={() =>
                                dispatch(
                                    northStarActions.setSidePanelNetwork(network.networkSymbol),
                                )
                            }
                        />
                    ))}
                </Column>
            )}
        </DetailsSection>
    );
};
