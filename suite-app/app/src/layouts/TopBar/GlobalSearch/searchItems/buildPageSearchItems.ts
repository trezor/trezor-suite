import { type TranslationFunction } from '@suite/intl';
import { selectIsRegionRestricted } from '@suite/regions';
import { type SuiteSettingsRootState } from '@suite/settings';
import { type DeviceRootState, selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { type MessageSystemRootState } from '@suite-common/message-system';
import {
    BellIcon,
    ClockCounterClockwiseIcon,
    GearIcon,
    GiftIcon,
    HouseIcon,
    PiggyBankIcon,
    RepeatIcon,
} from '@trezor/icons';

import { type GlobalSearchItem } from '../globalSearchTypes';

export type PageSearchItemsState = DeviceRootState &
    MessageSystemRootState &
    SuiteSettingsRootState;

type BuildPageSearchItemsParams = {
    state: PageSearchItemsState;
    translationString: TranslationFunction;
    isAssetFirstHome: boolean;
};

export const buildPageSearchItems = ({
    state,
    translationString,
    isAssetFirstHome,
}: BuildPageSearchItemsParams): GlobalSearchItem[] => {
    const isBitcoinOnly = selectHasBitcoinOnlyFirmware(state);
    const isRegionRestricted = selectIsRegionRestricted(state);

    const home: GlobalSearchItem = {
        id: 'page:home',
        section: 'pages',
        // The same name as the sidebar gives the page.
        title: translationString(isAssetFirstHome ? 'TR_HOME' : 'TR_DASHBOARD'),
        hint: { type: 'text', text: translationString('TR_GLOBAL_SEARCH_HINT_HOME') },
        keywords: ['home', 'dashboard', 'portfolio'],
        icon: { type: 'icon', icon: HouseIcon },
        target: { type: 'route', payload: { routeName: 'suite-index' } },
        isSuggested: true,
    };

    const swap: GlobalSearchItem = {
        id: 'page:swap',
        section: 'pages',
        title: translationString('TR_TRADING_SWAP'),
        hint: { type: 'text', text: translationString('TR_GLOBAL_SEARCH_HINT_SWAP') },
        keywords: ['exchange', 'trade', 'convert'],
        icon: { type: 'icon', icon: RepeatIcon },
        target: { type: 'trade', tradeType: 'exchange' },
        isSuggested: true,
    };

    const earn: GlobalSearchItem = {
        id: 'page:earn',
        section: 'pages',
        title: translationString('TR_EARN'),
        hint: { type: 'text', text: translationString('TR_GLOBAL_SEARCH_HINT_EARN') },
        keywords: ['staking', 'stake', 'yield', 'rewards'],
        icon: { type: 'icon', icon: PiggyBankIcon },
        target: { type: 'route', payload: { routeName: 'suite-earn' } },
        isSuggested: true,
    };

    const history: GlobalSearchItem = {
        id: 'page:history',
        section: 'pages',
        title: translationString('TR_HISTORY'),
        hint: { type: 'text', text: translationString('TR_GLOBAL_SEARCH_HINT_HISTORY') },
        keywords: ['transactions'],
        icon: { type: 'icon', icon: ClockCounterClockwiseIcon },
        target: { type: 'route', payload: { routeName: 'history-index' } },
        isSuggested: true,
    };

    const activity: GlobalSearchItem = {
        id: 'page:activity',
        section: 'pages',
        title: translationString('TR_NOTIFICATIONS'),
        hint: { type: 'text', text: translationString('TR_GLOBAL_SEARCH_HINT_ACTIVITY') },
        keywords: ['notifications', 'inbox'],
        icon: { type: 'icon', icon: BellIcon },
        target: { type: 'route', payload: { routeName: 'notifications-index' } },
        isSuggested: true,
    };

    const settings: GlobalSearchItem = {
        id: 'page:settings',
        section: 'pages',
        title: translationString('TR_SETTINGS'),
        keywords: ['preferences', 'options'],
        icon: { type: 'icon', icon: GearIcon },
        target: { type: 'route', payload: { routeName: 'settings-index' } },
        isSuggested: true,
    };

    const referAFriend: GlobalSearchItem = {
        id: 'page:refer-a-friend',
        section: 'pages',
        title: translationString('TR_REFER_A_FRIEND'),
        keywords: ['referral', 'invite'],
        icon: { type: 'icon', icon: GiftIcon },
        target: { type: 'route', payload: { routeName: 'suite-refer-a-friend' } },
    };

    return [
        home,
        ...(!isBitcoinOnly && !isRegionRestricted ? [swap] : []),
        ...(!isBitcoinOnly ? [earn] : []),
        history,
        activity,
        settings,
        referAFriend,
    ];
};
