import fixtures from './__fixtures__/address';
import * as baddress from './address';
import * as NETWORKS from './networks';
import * as bscript from './script';

// keyof typeof NETWORKS;
// @ts-expect-error expression of type string can't be used to index type
const getNetwork = (name?: any) => (name ? NETWORKS[name] : NETWORKS.bitcoin);

describe('address', () => {
    describe('fromBase58Check', () => {
        fixtures.standard.forEach(f => {
            if (!f.base58check) return;
            it(`decodes ${f.base58check} (${f.network})`, () => {
                const decode = baddress.fromBase58Check(f.base58check, getNetwork(f.network));
                expect(decode.version).toEqual(f.version);
                expect(decode.hash.toString('hex')).toEqual(f.hash);
            });
        });

        fixtures.invalid.fromBase58Check.forEach(f => {
            it(`throws on ${f.exception}`, () => {
                expect(() => {
                    baddress.fromBase58Check(f.address, getNetwork());
                }).toThrow(new RegExp(`${f.address} ${f.exception}`));
            });
        });
    });

    describe('fromBech32', () => {
        fixtures.standard.forEach(f => {
            if (!f.bech32) return;
            it(`decodes ${f.bech32}`, () => {
                const actual = baddress.fromBech32(f.bech32);
                expect(actual.version).toEqual(f.version);
                expect(actual.prefix).toEqual(getNetwork(f.network).bech32);
                expect(actual.data.toString('hex')).toEqual(f.data);
            });
        });

        fixtures.bech32.forEach(f => {
            it(`decodes ${f.address}`, () => {
                const actual = baddress.fromBech32(f.address);
                expect(actual.version).toEqual(f.version);
                expect(actual.data.toString('hex')).toEqual(f.data);
            });
        });

        fixtures.invalid.bech32.forEach(f => {
            it(`decode errors for ${f.address}(${f.exception})`, () => {
                expect(() => {
                    baddress.fromBech32(f.address);
                }).toThrow(new RegExp(f.exception));
            });
        });
    });

    describe('fromOutputScript', () => {
        fixtures.standard.forEach(f => {
            it(`encodes ${f.script.slice(0, 30)}... (${f.network})`, () => {
                const script = bscript.fromASM(f.script);
                const address = baddress.fromOutputScript(script, getNetwork(f.network));
                expect(address).toEqual(f.base58check || f.bech32?.toLowerCase());
            });
        });

        fixtures.invalid.fromOutputScript.forEach(f => {
            it(`throws when ${f.script.slice(0, 30)}... ${f.exception}`, () => {
                const script = bscript.fromASM(f.script);
                expect(() => {
                    baddress.fromOutputScript(script);
                }).toThrow(new RegExp(f.exception));
            });
        });
    });

    describe('toBech32', () => {
        fixtures.bech32.forEach(f => {
            const data = Buffer.from(f.data, 'hex');
            it(`encode ${f.address}`, () => {
                expect(baddress.toBech32(data, f.version, f.prefix)).toEqual(
                    f.address.toLowerCase(),
                );
            });
        });

        // TODO: These fixtures (according to TypeScript) have none of the data used below
        // fixtures.invalid.bech32.forEach((f, i) => {
        // eslint-disable-next-line jest/no-commented-out-tests
        //     it(`encode errors (${f.exception}`, () => {
        //         expect(() => {
        //             baddress.toBech32(Buffer.from(f.data, 'hex'), f.version, f.prefix);
        //         }).toThrow(new RegExp(f.exception));
        //     });
        // });
    });

    describe('toOutputScript', () => {
        fixtures.standard.forEach(f => {
            it(`decodes ${f.script.slice(0, 30)}... (${f.network})`, () => {
                const script = baddress.toOutputScript(
                    f.base58check || f.bech32 || '',
                    getNetwork(f.network),
                );

                expect(bscript.toASM(script)).toEqual(f.script);
            });
        });

        fixtures.invalid.toOutputScript.forEach(f => {
            it(`throws when ${f.exception} (${f.network})`, () => {
                const network = typeof f.network === 'string' ? getNetwork(f.network) : f.network;
                expect(() => {
                    baddress.toOutputScript(f.address, network);
                }).toThrow(new RegExp(`${f.address} ${f.exception}`));
            });
        });
    });

    describe('Bitcoin Cash P2SH32 and token-aware addresses', () => {
        fixtures.bitcoinCash.valid.forEach(f => {
            it(`${f.address} pays to ${f.type}`, () => {
                const network = getNetwork(f.network);
                expect(baddress.toOutputScript(f.address, network).toString('hex')).toBe(f.script);
                expect(baddress.getAddressType(f.address, network)).toBe(f.type);
                expect(baddress.fromOutputScript(Buffer.from(f.script, 'hex'), network)).toBe(
                    f.plainAddress,
                );
            });
        });

        fixtures.bitcoinCash.invalid.forEach(f => {
            it(`refuses ${f.description}`, () => {
                expect(() => baddress.toOutputScript(f.address, getNetwork(f.network))).toThrow(
                    'has no matching Script',
                );
            });
        });

        it('has no P2SH32 address on other networks', () => {
            const { script } = fixtures.bitcoinCash.valid[0];
            expect(() => baddress.fromOutputScript(Buffer.from(script, 'hex'))).toThrow(
                'has no matching Address',
            );
        });
    });

    describe('getAddressType', () => {
        fixtures.addressTypes.forEach(([network, address, type]) => {
            it(`${network} ${address}`, () => {
                expect(baddress.getAddressType(address, getNetwork(network))).toBe(type);
            });
        });
    });
});
