import { Divider } from '@trezor/components';

import { SellDetailCryptoAmount } from './SellDetailCryptoAmount';
import { SellDetailFiatAmount } from './SellDetailFiatAmount';
import { SellDetailTradeInfo } from './SellDetailTradeInfo';
import { DetailSidebar } from '../../../components/Detail/DetailSidebar';
import { DetailSidebarSection } from '../../../components/Detail/DetailSidebarSection';

export const SellDetailSidebar = () => (
    <DetailSidebar>
        <DetailSidebarSection>
            <SellDetailCryptoAmount />
        </DetailSidebarSection>
        <Divider margin={{ top: 0, bottom: 0 }} />
        <DetailSidebarSection>
            <SellDetailFiatAmount />
        </DetailSidebarSection>
        <Divider margin={{ top: 0, bottom: 0 }} />
        <DetailSidebarSection>
            <SellDetailTradeInfo />
        </DetailSidebarSection>
    </DetailSidebar>
);
