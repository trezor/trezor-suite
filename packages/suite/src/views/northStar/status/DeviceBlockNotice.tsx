import { Translation } from '@suite/intl';
import { Banner, Paragraph } from '@trezor/components';

import { DEVICE_BLOCK_MESSAGES } from './deviceBlockMessages';
import { type DeviceBlock } from './walletStatus';

type DeviceBlockNoticeProps = {
    block: DeviceBlock;
    /**
     * `alert` for a step the user is in the middle of: it is read out at once. `note` for a
     * button on a panel that is mostly read, where a quiet line under it is enough.
     */
    tone?: 'alert' | 'note';
    /** Names the notice, so the button it explains can point to it. */
    id?: string;
};

/** Says why a step that needs the Trezor cannot go ahead, and what to do about it. */
export const DeviceBlockNotice = ({ block, tone = 'alert', id }: DeviceBlockNoticeProps) =>
    tone === 'note' ? (
        <div id={id} role="status" data-testid={`@north-star/device-block/${block}`}>
            <Paragraph typographyStyle="body-sm" color="contentSecondary">
                <Translation id={DEVICE_BLOCK_MESSAGES[block]} />
            </Paragraph>
        </div>
    ) : (
        <div id={id} role="alert">
            <Banner
                intent="warning"
                description={<Translation id={DEVICE_BLOCK_MESSAGES[block]} />}
                data-testid={`@north-star/device-block/${block}`}
            />
        </div>
    );
