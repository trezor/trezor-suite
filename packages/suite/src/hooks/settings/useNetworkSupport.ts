import { useSelector } from 'react-redux';

import { selectNetworksBySupport } from '@suite/discovery';

export const useNetworkSupport = () => useSelector(selectNetworksBySupport);
