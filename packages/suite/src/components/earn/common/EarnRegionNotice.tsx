import { Translation } from '@suite/intl';
import { Banner } from '@trezor/components';

export const EarnRegionNotice = () => (
    <Banner intent="neutral" description={<Translation id="TR_EARN_REGION_RESTRICTED" />} />
);
