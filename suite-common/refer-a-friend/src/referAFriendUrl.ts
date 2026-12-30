import { TOR_URLS } from '@trezor/urls';
import { urlToOnion } from '@trezor/utils';

export type ReferAFriendApiEnvironment = 'local' | 'dev' | 'prod';

export const LOCAL_REFER_A_FRIEND_API_URL = 'http://127.0.0.1:4010/';
export const DEV_REFER_A_FRIEND_API_URL = 'https://dev.trezorio.sldev.cz/api/public/suite/';
export const PRODUCTION_REFER_A_FRIEND_API_URL = 'https://trezor.io/api/public/suite/';

const REFER_A_FRIEND_API_URL: Record<ReferAFriendApiEnvironment, string> = {
    local: LOCAL_REFER_A_FRIEND_API_URL,
    dev: DEV_REFER_A_FRIEND_API_URL,
    prod: PRODUCTION_REFER_A_FRIEND_API_URL,
};

export type GetReferAFriendApiUrl = () => string;

export type GetReferAFriendApiUrlDep = {
    getReferAFriendApiUrl: GetReferAFriendApiUrl;
};

type GetReferAFriendApiUrlParams = {
    env: ReferAFriendApiEnvironment;
    isTorEnabled: boolean;
};

export const getReferAFriendApiUrl = ({ env, isTorEnabled }: GetReferAFriendApiUrlParams) => {
    const url = REFER_A_FRIEND_API_URL[env];

    // Onion URLs are available for both trezor.io and sldev.cz, if they weren't, fallback to clearnet via tor.
    return isTorEnabled ? (urlToOnion(url, TOR_URLS) ?? url) : url;
};

type GetReferAFriendApiDefaultUrlParams = {
    isTorEnabled: boolean;
};

export const getReferAFriendApiDefaultUrl = ({
    isTorEnabled,
}: GetReferAFriendApiDefaultUrlParams) => getReferAFriendApiUrl({ env: 'prod', isTorEnabled });
