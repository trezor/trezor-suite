import { useSelector } from 'react-redux';

import { selectSelectedBuyProvider } from '@suite-common/trading';

import { ProviderInfoItem } from '../../../components/ProviderInfoItem/ProviderInfoItem';

export const BuyConfirmProvider = () => {
    const provider = useSelector(selectSelectedBuyProvider);

    if (!provider) {
        return null;
    }

    return (
        <ProviderInfoItem
            isLoading={false}
            name={provider.companyName}
            logoUrl={provider.logoUrl}
        />
    );
};
