import { type DebugRootState, selectIsDebugModeActive } from '@suite/debug';
import {
    type DesktopUpdateRootState,
    selectDesktopUpdateAllowPrerelease,
} from '@suite/desktop-update';
import { type MetadataRootState, selectSelectedLabelsProviderType } from '@suite/metadata';
import {
    selectAutodetectLanguage,
    selectAutodetectTheme,
    selectLanguage,
    selectTheme,
    selectTorOnionLinks,
} from '@suite/settings';
import { type SuiteLifecycleRootState, selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { type TorRootState, selectIsTorEnabled } from '@suite/tor';

import { selectSuiteTransports } from './suiteSelectors';
import { type SuiteRootState } from '../../reducers/suite/suiteReducer';

type SuiteLogsApplicationInfoRootState = SuiteRootState &
    SuiteLifecycleRootState &
    TorRootState &
    MetadataRootState &
    DesktopUpdateRootState &
    DebugRootState;

export const selectRedactedDesktopApplicationInfo = (state: SuiteLogsApplicationInfoRootState) => ({
    debugMenu: selectIsDebugModeActive(state),
    online: selectIsSuiteOnline(state),
    language: selectLanguage(state),
    autodetectLanguage: selectAutodetectLanguage(state),
    theme: selectTheme(state),
    autodetectTheme: selectAutodetectTheme(state),
    tor: selectIsTorEnabled(state),
    torOnionLinks: selectTorOnionLinks(state),
    transports: selectSuiteTransports(state),
    earlyAccessProgram: selectDesktopUpdateAllowPrerelease(state),
    labeling: selectSelectedLabelsProviderType(state),
});
