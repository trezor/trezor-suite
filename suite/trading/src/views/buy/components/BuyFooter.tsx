import { useSelector } from 'react-redux';

import { selectSelectedBuyProvider } from '@suite-common/trading';

import { Footer } from '../../../components/Footer/Footer';

export const BuyFooter = () => {
    const provider = useSelector(selectSelectedBuyProvider);

    return <Footer companyName={provider?.companyName} termsUrl={provider?.termsUrl} />;
};
