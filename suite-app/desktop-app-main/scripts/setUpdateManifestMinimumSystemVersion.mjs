import fs from 'node:fs';
import path from 'node:path';

import { minimumSystemKernelVersions } from './minimumSystemKernelVersions.mjs';

// electron-builder cannot write `minimumSystemVersion` into the update manifests, so it is set after
// the build. Apps which find a higher version there than their `os.release()` do not offer the update.
// Usage: node setUpdateManifestMinimumSystemVersion.mjs <electron-builder output directory>
// Note that Trezor Suite v24.9.2 is the first released version affected by this config (i.e. it will block update if OS is unsupported).

/** @type {Record<string, string>} */
const kernelVersionByManifestFileName = {
    'latest.yml': minimumSystemKernelVersions.win,
    'latest-mac.yml': minimumSystemKernelVersions.mac,
};

const minimumSystemVersionLine = /^minimumSystemVersion:.*$/m;

/**
 * @param {string} manifest raw file content of the corresponding latest*.yml
 * @param {string} kernelVersion
 */
const setMinimumSystemVersion = (manifest, kernelVersion) => {
    // Quoted, so that YAML never reads the version as a number.
    const line = `minimumSystemVersion: '${kernelVersion}'`;

    return minimumSystemVersionLine.test(manifest)
        ? manifest.replace(minimumSystemVersionLine, line)
        : `${manifest.endsWith('\n') ? manifest : `${manifest}\n`}${line}\n`;
};

const outputDirectory = process.argv[2];

if (!outputDirectory) {
    console.error('Missing the electron-builder output directory argument.');
    process.exit(1);
}

let updatedManifestCount = 0;

for (const [manifestFileName, kernelVersion] of Object.entries(kernelVersionByManifestFileName)) {
    const manifestPath = path.resolve(outputDirectory, manifestFileName);

    if (fs.existsSync(manifestPath)) {
        const manifest = fs.readFileSync(manifestPath, 'utf8');
        fs.writeFileSync(manifestPath, setMinimumSystemVersion(manifest, kernelVersion));
        // eslint-disable-next-line no-console
        console.info(`Set minimumSystemVersion ${kernelVersion} in ${manifestPath}`);
        updatedManifestCount++;
    }
}

if (updatedManifestCount === 0) {
    console.error(`No Windows or macOS update manifest found in ${outputDirectory}.`);
    process.exit(1);
}
