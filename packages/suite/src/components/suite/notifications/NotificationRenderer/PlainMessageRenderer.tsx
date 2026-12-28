import { CheckIcon } from '@trezor/icons';

import { usePlainMessageUndo } from '#src/views/northStar/details/usePlainMessageUndo';

import type { NotificationRendererProps } from './NotificationRendererProps';

type PlainMessageRendererProps = NotificationRendererProps<'plain-message'>;

/** A plain confirmation, with "Undo" while the change it confirms can still be taken back. */
export const PlainMessageRenderer = ({ render: View, notification }: PlainMessageRendererProps) => {
    const undo = usePlainMessageUndo(notification);

    return (
        <View
            notification={notification}
            variant="transparent"
            icon={CheckIcon}
            message={notification.translationKey}
            messageValues={notification.values}
            action={
                undo === undefined
                    ? undefined
                    : {
                          label: 'TR_NS_UNDO',
                          onClick: undo,
                          dataTestId: '@north-star/toast/undo',
                      }
            }
        />
    );
};
