import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { suiteSettingsActions } from '@suite/settings';
import { Column, Modal, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { MigrationAccountRow } from './MigrationAccountRow';
import {
    type MultichainAccountsRootState,
    selectMultichainAccountIds,
} from '../multichainAccounts/multichainAccountSelectors';

type MigrationDialogProps = {
    deviceState: string;
};

/**
 * The one moment the regrouping is explained: which of the accounts the user knew now make up
 * which multi-chain account, and that nothing moved.
 */
export const MigrationDialog = ({ deviceState }: MigrationDialogProps) => {
    const multichainAccountIds = useSelector((state: MultichainAccountsRootState) =>
        selectMultichainAccountIds(state),
    );
    const { dispatch } = useServices(injectDispatch);

    const confirm = () => dispatch(suiteSettingsActions.markMultichainIntroSeen(deviceState));

    return (
        <Modal
            heading={<Translation id="TR_NS_MIGRATION_TITLE" />}
            description={<Translation id="TR_NS_MIGRATION_DESCRIPTION" />}
            onCancel={confirm}
            data-testid="@north-star/migration"
            bottomContent={
                <Modal.Button onClick={confirm} data-testid="@north-star/migration/confirm">
                    <Translation id="TR_NS_MIGRATION_CONFIRM" />
                </Modal.Button>
            }
        >
            <Column gap={16} alignItems="stretch">
                {multichainAccountIds.map(id => (
                    <MigrationAccountRow key={id} multichainAccountId={id} />
                ))}
                <Paragraph typographyStyle="body-sm" color="contentSecondary">
                    <Translation id="TR_NS_MIGRATION_FOOTNOTE" />
                </Paragraph>
            </Column>
        </Modal>
    );
};
