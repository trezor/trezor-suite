import { useState } from 'react';

import { Translation } from '@suite/intl';
import { injectReloadApp } from '@suite-common/suite-types';
import { H3, Modal, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { LockIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { resetSuiteAppThunk } from '@trezor/suite';

export const DatabaseLockedModal = () => {
    const { dispatch, reloadApp } = useServices(injectDispatch, injectReloadApp);
    const [isDeleting, setIsDeleting] = useState(false);

    const deleteLocalData = () => {
        setIsDeleting(true);
        dispatch(resetSuiteAppThunk());
    };

    return (
        <Modal
            icon={LockIcon}
            intent="warning"
            bottomContent={
                <>
                    <Modal.Button onClick={reloadApp} isDisabled={isDeleting} intent="brand">
                        <Translation id="TR_TRY_AGAIN" />
                    </Modal.Button>
                    <Modal.Button
                        onClick={deleteLocalData}
                        isLoading={isDeleting}
                        intent="critical"
                        priority="secondary"
                    >
                        <Translation id="TR_DELETE_LOCAL_DATA" />
                    </Modal.Button>
                </>
            }
        >
            <H3 data-testid="@modal/database-locked/heading">
                <Translation id="TR_DATABASE_LOCKED" />
            </H3>
            <Paragraph intent="neutral" priority="secondary">
                <Translation id="TR_DATABASE_LOCKED_DESCRIPTION" />
            </Paragraph>
        </Modal>
    );
};
