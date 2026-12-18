import { Translation } from '@suite/intl';
import { openModal } from '@suite/modal';
import { type TrezorDevice } from '@suite-common/suite-types';
import { Button, Row, ShortcutBadge, Tooltip } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { PlusIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useDiscovery } from '#src/hooks/suite/useDiscovery';

const getExplanationMessage = (device: TrezorDevice | undefined, discoveryIsRunning: boolean) => {
    if (!device?.connected) {
        return <Translation id="TR_TO_ADD_NEW_ACCOUNT_PLEASE_CONNECT" />;
    } else if (discoveryIsRunning) {
        return <Translation id="TR_TO_ADD_NEW_ACCOUNT_WAIT_FOR_DISCOVERY" />;
    }
};

export const AddAccountButton = () => {
    const { device, isDiscoveryRunning } = useDiscovery();
    const { dispatch } = useServices(injectDispatch);
    const tooltipMessage = getExplanationMessage(device, isDiscoveryRunning);

    const handleOnClick = () => {
        if (!device) {
            return;
        }

        dispatch(
            openModal({
                type: 'add-account',
                device,
            }),
        );
    };

    return (
        <Tooltip
            content={
                tooltipMessage ?? (
                    <Row gap={12}>
                        <Translation id="TR_ADD_ACCOUNT" />
                        <ShortcutBadge shortcut={['ALT', 'KEY_A']} />
                    </Row>
                )
            }
        >
            <Button
                iconLeft={PlusIcon}
                isDisabled={isDiscoveryRunning || !device?.connected}
                onClick={handleOnClick}
                data-testid="@manage-accounts/add-account"
            >
                <Translation id="TR_ADD_ACCOUNT" />
            </Button>
        </Tooltip>
    );
};
