import { events } from '@suite-common/analytics';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { Button } from '@suite-native/atoms';
import { useCopyToClipboard } from '@suite-native/clipboard';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';

type CopyLinkButtonProps = {
    link: string;
};

export const CopyLinkButton = ({ link }: CopyLinkButtonProps) => {
    const copyToClipboard = useCopyToClipboard();
    const { analytics } = useServices(injectNativeAnalytics);

    const copyLink = () => {
        analytics.report({
            type: events.promoReferAFriendEvent.name,
            payload: { action: 'copy-link' },
        });

        return copyToClipboard(link);
    };

    return (
        <Button iconLeft="copySimple" intent="neutral" size="medium" onPress={copyLink}>
            <Translation id="referAFriend.buttons.copyLink" />
        </Button>
    );
};
