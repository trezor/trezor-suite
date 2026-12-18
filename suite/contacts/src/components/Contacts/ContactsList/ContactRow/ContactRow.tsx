import { useSelector } from 'react-redux';

import {
    type ContactsRootState,
    removeContactThunk,
    selectIsContactsExperimentalFeaturesOn,
    showContactOnTrezorThunk,
} from '@suite-common/contacts';
import { type DeviceRootState } from '@suite-common/device';
import { type SuiteSyncDataRootState } from '@suite-common/suite-sync';
import { Button, Column, Row, Text } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { RequestAddressButtons } from './RequestAddressButtons/RequestAddressButtons';
import {
    selectContactAddressCount,
    selectContactAutoAnswerError,
} from '../../../../contactsSelectors';
import { ContactsErrorMessage } from '../../ContactsErrorMessage';
import { useContactsAction } from '../../useContactsAction';

export type ContactRowProps = {
    staticSessionId: StaticSessionId;
    contactId: string;
    name: string;
};

const getAddressCountText = (count: number) => {
    if (count === 0) {
        return 'No address yet: add their payment card';
    }

    return count === 1 ? '1 address' : `${count} addresses`;
};

/** A contact with its contact ID, the addresses the wallet can pay, and every action on it. */
export const ContactRow = ({ staticSessionId, contactId, name }: ContactRowProps) => {
    const addressCount = useSelector((state: SuiteSyncDataRootState) =>
        selectContactAddressCount(state, { staticSessionId, contactId }),
    );
    const autoAnswerError = useSelector((state: ContactsRootState & DeviceRootState) =>
        selectContactAutoAnswerError(state, contactId),
    );
    // Showing the contact on the Trezor authorizes its name again, an experimental message the
    // Trezor refuses with experimental features off. Removing it needs only Suite Sync.
    const isExperimentalFeaturesOn = useSelector(selectIsContactsExperimentalFeaturesOn);
    const { dispatch } = useServices(injectDispatch);
    const show = useContactsAction(() =>
        dispatch(showContactOnTrezorThunk({ contactId })).unwrap(),
    );
    const remove = useContactsAction(() => dispatch(removeContactThunk({ contactId })).unwrap());

    const isBusy = show.isRunning || remove.isRunning;
    const error = show.error ?? remove.error;

    return (
        <Column gap={8} alignItems="stretch" data-testid={`@contacts/contact/${name}`}>
            <Column alignItems="flex-start">
                <Text typographyStyle="body-md-strong">{name}</Text>
                <Text
                    isMonospaced
                    typographyStyle="body-xs"
                    intent="neutral"
                    priority="secondary"
                    wordBreak="break-all"
                >
                    {contactId}
                </Text>
                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    {getAddressCountText(addressCount)}
                </Text>
            </Column>

            <Row gap={8} flexWrap="wrap" alignItems="flex-start">
                <RequestAddressButtons
                    staticSessionId={staticSessionId}
                    contactId={contactId}
                    name={name}
                />
                <Button
                    size="small"
                    priority="secondary"
                    isLoading={show.isRunning}
                    isDisabled={!isExperimentalFeaturesOn || isBusy}
                    onClick={show.run}
                >
                    Show on Trezor
                </Button>
                <Button
                    size="small"
                    intent="critical"
                    priority="secondary"
                    isLoading={remove.isRunning}
                    isDisabled={isBusy}
                    onClick={remove.run}
                >
                    Remove contact
                </Button>
            </Row>

            {error !== undefined && (
                <Text typographyStyle="body-sm" intent="critical">
                    <ContactsErrorMessage error={error} />
                </Text>
            )}
            {autoAnswerError !== undefined && (
                <Text typographyStyle="body-sm" intent="critical">
                    {'Suite could not send this contact an address.'}{' '}
                    <ContactsErrorMessage error={autoAnswerError} />
                </Text>
            )}
        </Column>
    );
};
