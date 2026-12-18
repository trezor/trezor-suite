import { Footer } from '../../../components/Footer/Footer';
import { useSelectedBuyProvider } from '../hooks/useSelectedBuyProvider';

export const BuyFooter = () => {
    const { companyName, termsUrl } = useSelectedBuyProvider();

    return <Footer companyName={companyName} termsUrl={termsUrl} />;
};
