import { selectLanguage } from '@suite/settings';
import { useMessageSystemStaking as useMessageSystemStakingCore } from '@suite-common/message-system';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { useSelector } from './useSelector';

export const useMessageSystemStaking = (networkSymbol?: NetworkSymbol) => {
    const locale = useSelector(selectLanguage);

    return useMessageSystemStakingCore({ networkSymbol, locale });
};
