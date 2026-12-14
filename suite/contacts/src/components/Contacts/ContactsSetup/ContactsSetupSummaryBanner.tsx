import { Translation, type TranslationKey } from '@suite/intl';
import { Banner, type BannerIntent } from '@trezor/components';

import { type ContactsSetupSummary } from '../../../contactsSetupSelectors';

type CollapsedContactsSetupSummary = Exclude<ContactsSetupSummary, 'attention'>;

type SummaryBanner = {
    intent: BannerIntent;
    messageId: TranslationKey;
};

const SUMMARY_BANNERS: Record<CollapsedContactsSetupSummary, SummaryBanner> = {
    complete: { intent: 'neutral', messageId: 'TR_CONTACTS_SETUP_COMPLETE' },
    'key-missing': { intent: 'info', messageId: 'TR_CONTACTS_SETUP_KEY_MISSING_SUMMARY' },
    'messaging-failed': {
        intent: 'warning',
        messageId: 'TR_CONTACTS_SETUP_MESSAGING_FAILED_SUMMARY',
    },
    'needs-device': { intent: 'neutral', messageId: 'TR_CONTACTS_SETUP_NEEDS_DEVICE' },
    checking: { intent: 'neutral', messageId: 'TR_CONTACTS_SETUP_CHECKING' },
};

export type ContactsSetupSummaryBannerProps = {
    summary: CollapsedContactsSetupSummary;
    onShow: () => void;
};

/** The contacts setup in one line, and the way back to its steps. */
export const ContactsSetupSummaryBanner = ({
    summary,
    onShow,
}: ContactsSetupSummaryBannerProps) => {
    const { intent, messageId } = SUMMARY_BANNERS[summary];

    return (
        <Banner
            intent={intent}
            icon
            isLoading={summary === 'checking'}
            description={<Translation id={messageId} />}
            rightContent={
                <Banner.Button onClick={onShow} data-testid="@contacts/setup/show">
                    <Translation id="TR_CONTACTS_SETUP_SHOW" />
                </Banner.Button>
            }
            data-testid="@contacts/setup/summary"
        />
    );
};
