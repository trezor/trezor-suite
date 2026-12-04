export type GetMessageSystemConfigJwsParams = {
    isLocal: boolean;
};

export type MessageSystemConfigJws = {
    configJws: string;
    isRemote: boolean;
};

export type GetMessageSystemConfigJws = (
    params: GetMessageSystemConfigJwsParams,
) => Promise<MessageSystemConfigJws>;

export type GetMessageSystemConfigJwsDep = {
    getMessageSystemConfigJws: GetMessageSystemConfigJws;
};

export type MessageSystemFetchIntervals = {
    fetchMs: number;
    checkMs: number;
};

export type MessageSystemFetchIntervalsDep = {
    messageSystemFetchIntervals: MessageSystemFetchIntervals;
};
