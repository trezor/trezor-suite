/* eslint-disable no-console */

// Updates pinned/config.v1.jws to the live production config released by
// trezor-suite-remote-config. Run it when preparing a Suite release and commit the change in a
// regular pull request; it writes the file and commits nothing.

import * as fs from 'fs-extra';

import {
    PINNED_JWS_PATH,
    assertNoRollback,
    getProductionReleaseUrl,
    verifyProductionJws,
} from './remoteConfig';
import { CONFIG_URL_REMOTE } from '../src/messageSystemConstants';

const download = async (url: string) => {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw Error(`GET ${url} failed: HTTP ${response.status}`);

    return response.text();
};

const updatePinnedConfig = async () => {
    const liveJws = await download(CONFIG_URL_REMOTE.stable);
    const live = verifyProductionJws(liveJws, CONFIG_URL_REMOTE.stable);

    const releaseUrl = getProductionReleaseUrl(live.sequence);
    const archivedJws = await download(releaseUrl);
    if (archivedJws !== liveJws) {
        throw Error(`${CONFIG_URL_REMOTE.stable} differs from ${releaseUrl}. Nothing was written.`);
    }

    if (fs.existsSync(PINNED_JWS_PATH)) {
        const pinnedJws = fs.readFileSync(PINNED_JWS_PATH, 'utf-8');
        const pinned = verifyProductionJws(pinnedJws, PINNED_JWS_PATH);
        if (pinned.sequence === live.sequence && pinnedJws === liveJws) {
            console.log(`The pinned config is already sequence ${live.sequence}.`);

            return;
        }
        assertNoRollback({
            current: { jws: liveJws, sequence: live.sequence },
            previous: { jws: pinnedJws, sequence: pinned.sequence },
            label: 'The live production config',
        });
    }

    fs.outputFileSync(PINNED_JWS_PATH, liveJws);
    console.log(`Pinned production config sequence ${live.sequence} from ${releaseUrl}.`);
};

updatePinnedConfig().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
