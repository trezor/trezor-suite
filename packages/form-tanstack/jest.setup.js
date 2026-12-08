const { TextEncoder, TextDecoder } = require('util');

// jsdom ships neither, and @evolu/common pulls in @noble/hashes which needs TextEncoder at import time.
Object.assign(global, { TextDecoder, TextEncoder });
