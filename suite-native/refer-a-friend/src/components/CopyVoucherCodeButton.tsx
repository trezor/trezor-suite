import { events } from '@suite-common/analytics';
import { injectNativeAnalytics } from '@suite-native/analytics';
import { Button } from '@suite-native/atoms';
import { useCopyToClipboard } from '@suite-native/clipboard';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';

type CopyVoucherCodeButtonProps = {
    code: string;
};

export const CopyVoucherCodeButton = ({ code }: CopyVoucherCodeButtonProps) => {
    const copyToClipboard = useCopyToClipboard();
    const { analytics } = useServices(injectNativeAnalytics);

    const copyCode = () => {
        analytics.report({
            type: events.promoReferAFriendEvent.name,
            payload: { action: 'copy-voucher' },
        });

        return copyToClipboard(code);
    };

    return (
        <Button iconLeft="copySimple" onPress={copyCode}>
            <Translation id="referAFriend.buttons.copyVoucherCode" />
        </Button>
    );
};
