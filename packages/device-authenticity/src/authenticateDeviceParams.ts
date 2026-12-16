import { MessagesSchema as PROTO } from '@trezor/protobuf';
import { type Static, type TUnsafe, Type } from '@trezor/schema-utils';

import { DeviceAuthenticityBlacklistConfig } from './config/deviceAuthenticityBlacklistConfigTypes';
import { DeviceAuthenticityConfig } from './config/deviceAuthenticityConfigTypes';

// [typescript-performance]: Keep these explicit schema aliases to prevent TypeScript from expanding
// the nested inferred types in the emitted declaration.
type DeviceAuthenticityConfigSchema = TUnsafe<Static<typeof DeviceAuthenticityConfig>>;
type DeviceAuthenticityBlacklistConfigSchema = TUnsafe<
    Static<typeof DeviceAuthenticityBlacklistConfig>
>;

const deviceAuthenticityConfigSchema: DeviceAuthenticityConfigSchema = DeviceAuthenticityConfig;
const deviceAuthenticityBlacklistConfigSchema: DeviceAuthenticityBlacklistConfigSchema =
    DeviceAuthenticityBlacklistConfig;

export type AuthenticateDeviceParams = Static<typeof AuthenticateDeviceParams>;
export const AuthenticateDeviceParams = Type.Object({
    // Model the client knows the device as. The check fails unless the device reports the same model.
    expectedDeviceModel: Type.KeyOfEnum(PROTO.DeviceModelInternal),
    config: Type.Optional(deviceAuthenticityConfigSchema),
    blacklistConfig: Type.Optional(deviceAuthenticityBlacklistConfigSchema),
    allowDebugKeys: Type.Optional(Type.Boolean()),
});
