import { useSelector } from 'react-redux';

import { useMessageSystemStaking as useMessageSystemStakingCore } from '@suite-common/message-system';
import { selectLocale } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const useMessageSystemStaking = (networkSymbol?: NetworkSymbol | null) => {
    const locale = useSelector(selectLocale);

    return useMessageSystemStakingCore({ networkSymbol, locale });
};
