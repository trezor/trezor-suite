import { Divider } from '@trezor/components';

import { BuyDetailCryptoAmount } from './BuyDetailCryptoAmount';
import { BuyDetailFiatAmount } from './BuyDetailFiatAmount';
import { BuyDetailTradeInfo } from './BuyDetailTradeInfo';
import { DetailSidebar } from '../../../components/Detail/DetailSidebar';
import { DetailSidebarSection } from '../../../components/Detail/DetailSidebarSection';

export const BuyDetailSidebar = () => (
    <DetailSidebar>
        <DetailSidebarSection>
            <BuyDetailFiatAmount />
        </DetailSidebarSection>
        <Divider margin={{ top: 0, bottom: 0 }} />
        <DetailSidebarSection>
            <BuyDetailCryptoAmount />
        </DetailSidebarSection>
        <Divider margin={{ top: 0, bottom: 0 }} />
        <DetailSidebarSection>
            <BuyDetailTradeInfo />
        </DetailSidebarSection>
    </DetailSidebar>
);
