import { Footer } from '../../../components/Footer/Footer';
import { useBuyDetailTrade } from '../hooks/useBuyDetailTrade';

export const BuyDetailFooter = () => {
    const { provider } = useBuyDetailTrade();

    return <Footer companyName={provider?.companyName} termsUrl={provider?.termsUrl} />;
};
