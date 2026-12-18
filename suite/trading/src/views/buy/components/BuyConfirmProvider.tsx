import { ProviderInfoItem } from '../../../components/ProviderInfoItem/ProviderInfoItem';
import { useSelectedBuyProvider } from '../hooks/useSelectedBuyProvider';

export const BuyConfirmProvider = () => {
    const { name, logoUrl, isLoading } = useSelectedBuyProvider();

    return <ProviderInfoItem isLoading={isLoading} name={name} logoUrl={logoUrl} />;
};
