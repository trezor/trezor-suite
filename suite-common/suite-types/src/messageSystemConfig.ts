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
