import { useSelector } from 'react-redux';

import { selectSubmittedBuyQuote } from '@suite-common/trading';

/**
 * The provider of the buy quote saved for the confirm step.
 */
export const useSelectedBuyProvider = () => {
    const provider = useSelector(selectSubmittedBuyQuote)?.provider;

    return {
        name: provider?.companyName ?? '',
        companyName: provider?.companyName,
        logoUrl: provider?.logoUrl,
        termsUrl: provider?.termsUrl,
    };
};
