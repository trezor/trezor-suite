export const LOGGER_TOPICS = {
    // npm package related
    CONNECT: '@trezor/connect',
    WEB: '@trezor/connect-web',
    WEBEXTENSION: '@trezor/connect-webextension',
    // api related
    CORE: '@trezor/connect/Core',
    // device related
    DEVICE: '@trezor/connect/Device',
    DEVICE_COMMANDS: '@trezor/connect/DeviceCommands',
    TRANSPORT: '@trezor/transport',
} as const;

export type LoggerTopic = (typeof LOGGER_TOPICS)[keyof typeof LOGGER_TOPICS];
