import { Footer } from '../../../components/Footer/Footer';
import { useSellDetailTrade } from '../hooks/useSellDetailTrade';

export const SellDetailFooter = () => {
    const { provider } = useSellDetailTrade();

    return <Footer companyName={provider?.companyName} termsUrl={provider?.termsUrl} />;
};
