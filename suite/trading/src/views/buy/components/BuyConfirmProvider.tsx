import { ProviderInfoItem } from '../../../components/ProviderInfoItem/ProviderInfoItem';
import { useSelectedBuyProvider } from '../hooks/useSelectedBuyProvider';

export const BuyConfirmProvider = () => {
    const { name, logoUrl } = useSelectedBuyProvider();

    return <ProviderInfoItem name={name} logoUrl={logoUrl} />;
};
