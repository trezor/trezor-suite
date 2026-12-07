import { events } from '@suite-common/analytics';
import type { ActiveReferralAccount } from '@suite-common/refer-a-friend';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { Button } from '@suite-native/atoms';
import { useCopyToClipboard } from '@suite-native/clipboard';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';

type CopyLinkButtonProps = {
    activeReferralAccount: ActiveReferralAccount;
};

export const CopyLinkButton = ({ activeReferralAccount }: CopyLinkButtonProps) => {
    const copyToClipboard = useCopyToClipboard();
    const { analytics } = useServices(injectNativeAnalytics);

    if (activeReferralAccount.redemptionPeriodResetsAt) {
        return null;
    }

    const copyLink = () => {
        analytics.report({
            type: events.promoReferAFriendEvent.name,
            payload: { action: 'copy-link' },
        });

        return copyToClipboard(activeReferralAccount.shareUrl);
    };

    return (
        <Button iconLeft="copySimple" intent="neutral" size="medium" onPress={copyLink}>
            <Translation id="referAFriend.buttons.copyLink" />
        </Button>
    );
};
