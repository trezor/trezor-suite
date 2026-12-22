/* eslint-disable no-console */

// Prepares files/config.v1.ts, the config bundled as the offline fallback:
//
//   yarn remote-config:build                  codesign build: pinned production config,
//                                             otherwise the stub, or keep a --source build
//   yarn remote-config:build --source <path>  a trezor-suite-remote-config source, signed by the
//                                             develop key with test metadata (sequence 0)
//   yarn remote-config:build --stub           the stub
//   yarn remote-config:build --pinned         the pinned production config
//
// Builds never sign with the production key, assign a sequence or download anything.

import * as fs from 'fs-extra';
import { resolve } from 'path';
import { parseArgs } from 'util';

import { jwsPublicKeys } from '@trezor/env-utils';

import {
    IS_PINNED_CONFIG_ENABLED,
    PINNED_JWS_PATH,
    STUB_JWS_PATH,
    isCodesignBuildEnv,
    readBundledOrigin,
    signSourceForPreview,
    verifyConfigJws,
    verifyProductionJws,
    writeBundledTs,
} from './remoteConfig';
import { signLegacyConfig } from './sign-config';

const { values: args } = parseArgs({
    options: {
        source: { type: 'string' },
        stub: { type: 'boolean', default: false },
        pinned: { type: 'boolean', default: false },
    },
    strict: true,
});

const buildPinned = () => {
    const configJws = fs.readFileSync(PINNED_JWS_PATH, 'utf-8');
    const { sequence } = verifyProductionJws(configJws, PINNED_JWS_PATH);
    writeBundledTs(configJws, 'pinned');
    console.log(`Bundled the pinned production config, sequence ${sequence}.`);
};

const buildStub = () => {
    const configJws = fs.readFileSync(STUB_JWS_PATH, 'utf-8');
    verifyConfigJws(configJws, jwsPublicKeys.dev, STUB_JWS_PATH);
    writeBundledTs(configJws, 'stub');
    console.log('Bundled the stub config (develop key, sequence 0).');
};

const buildSource = (path: string) => {
    const sourcePath = resolve(process.env.INIT_CWD ?? process.cwd(), path);
    if (!fs.existsSync(sourcePath)) throw Error(`${sourcePath} does not exist.`);
    const configJws = signSourceForPreview(fs.readFileSync(sourcePath, 'utf-8'), sourcePath);
    writeBundledTs(configJws, `source ${sourcePath}`);
    console.log(
        `Bundled ${sourcePath}, signed by the develop key with sequence 0. ` +
            'Switch Settings → Debug → Message system to Local to use it.',
    );
};

const isKeptOrigin = (origin: string | undefined) =>
    origin === 'legacy' || origin?.startsWith('source ');

const selectedModes = [args.source !== undefined, args.stub, args.pinned].filter(Boolean);
if (selectedModes.length > 1) throw Error('Use only one of --source, --stub and --pinned.');

if (args.source !== undefined) {
    buildSource(args.source);
} else if (args.stub) {
    buildStub();
} else if (args.pinned) {
    buildPinned();
} else if (isCodesignBuildEnv()) {
    if (IS_PINNED_CONFIG_ENABLED) {
        buildPinned();
    } else {
        signLegacyConfig();
    }
} else if (isKeptOrigin(readBundledOrigin())) {
    // Lib builds run this too; keep a config the developer built on purpose.
    console.log(
        `Keeping the bundled config from ${readBundledOrigin()}. ` +
            'Run `yarn remote-config:build --stub` to go back to the stub.',
    );
} else {
    buildStub();
}
