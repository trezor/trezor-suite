import { useSelector } from 'react-redux';

import { selectHasExperimentalFeature } from '@suite/settings';

const selectIsTopBarEnabled = selectHasExperimentalFeature('global-search');

/** The top bar and its global search are a proof of concept behind an experimental feature. */
export const useIsTopBarEnabled = (): boolean => useSelector(selectIsTopBarEnabled);
