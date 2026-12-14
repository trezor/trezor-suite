import { useSelector } from 'react-redux';

import { Translation, type TranslationKey } from '@suite/intl';
import { turnOnContactsSuiteSyncThunk } from '@suite-common/contacts';
import { Button, Column, Paragraph, StepList, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { SuiteSyncStepErrorMessage } from './SuiteSyncStepErrorMessage';
import {
    CONTACTS_SUITE_SYNC_STEP_STATUS,
    type ContactsSuiteSyncStepState,
    selectContactsSuiteSyncStepState,
} from '../../../../contactsSetupSelectors';
import { useContactsAction } from '../../useContactsAction';
import { STEP_LIST_ITEM_STATES } from '../stepListItemStates';

const STATUS_MESSAGES: Record<ContactsSuiteSyncStepState, TranslationKey> = {
    done: 'TR_CONTACTS_SETUP_SUITE_SYNC_DONE',
    'turn-on': 'TR_CONTACTS_SETUP_SUITE_SYNC_OFF',
    allow: 'TR_CONTACTS_SETUP_SUITE_SYNC_KEYS_NEEDED',
    'wallet-loading': 'TR_CONTACTS_SETUP_SUITE_SYNC_WALLET_LOADING',
    'needs-device': 'TR_CONTACTS_ERROR_NO_DEVICE',
    unavailable: 'TR_CONTACTS_SETUP_SUITE_SYNC_UNAVAILABLE',
    unsupported: 'TR_CONTACTS_SETUP_SUITE_SYNC_UNSUPPORTED',
    'firmware-upgrade-needed': 'TR_CONTACTS_SETUP_SUITE_SYNC_FIRMWARE',
};

/** Contacts live in the wallet's Suite Sync. */
export const SuiteSyncStep = () => {
    const stepState = useSelector(selectContactsSuiteSyncStepState);
    const { dispatch } = useServices(injectDispatch);
    const turnOn = useContactsAction(() => dispatch(turnOnContactsSuiteSyncThunk()).unwrap());

    const status = CONTACTS_SUITE_SYNC_STEP_STATUS[stepState];

    return (
        <StepList.Item
            title={<Translation id="TR_CONTACTS_SETUP_SUITE_SYNC_TITLE" />}
            state={STEP_LIST_ITEM_STATES[status]}
            isLoading={stepState === 'wallet-loading'}
            data-testid="@contacts/setup/suite-sync"
        >
            <Column gap={8} alignItems="flex-start">
                <Paragraph typographyStyle="body-sm" intent="neutral" priority="secondary">
                    <Translation id="TR_CONTACTS_SETUP_SUITE_SYNC_DESCRIPTION" />
                </Paragraph>
                <Text
                    typographyStyle="body-sm"
                    intent={status === 'blocked' ? 'warning' : undefined}
                    data-testid="@contacts/setup/suite-sync/status"
                >
                    <Translation id={STATUS_MESSAGES[stepState]} />
                </Text>
                {status === 'todo' && (
                    <Button
                        size="small"
                        isLoading={turnOn.isRunning}
                        onClick={turnOn.run}
                        data-testid="@contacts/setup/suite-sync/turn-on"
                    >
                        <Translation
                            id={
                                stepState === 'allow'
                                    ? 'TR_SUITE_SYNC_GET_KEYS'
                                    : 'TR_CONTACTS_SETUP_SUITE_SYNC_TURN_ON'
                            }
                        />
                    </Button>
                )}
                {status === 'todo' && turnOn.error !== undefined && (
                    <Text
                        typographyStyle="body-sm"
                        intent="critical"
                        data-testid="@contacts/setup/suite-sync/error"
                    >
                        <SuiteSyncStepErrorMessage error={turnOn.error} />
                    </Text>
                )}
            </Column>
        </StepList.Item>
    );
};
