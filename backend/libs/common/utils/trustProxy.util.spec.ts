import express from 'express';
import { request as httpRequest, type Server } from 'http';
import type { AddressInfo } from 'net';

import { parseTrustedProxies } from '@libs/common/utils/trustProxy.util';

// The request reaches this server from 127.0.0.1, like it reaches the backend from the frontend container (a trusted proxy).
// X-Forwarded-For is what nginx writes ($proxy_add_x_forwarded_for) and the frontend passes on unchanged.
describe('parseTrustedProxies', () => {
    let server: Server;
    let port: number;

    beforeAll((done) => {
        const app = express();
        app.set('trust proxy', parseTrustedProxies('loopback, 10.0.10.0/24'));
        app.get('/ip', (req, res) => {
            res.send(req.ip);
        });
        server = app.listen(0, '127.0.0.1', () => {
            port = (server.address() as AddressInfo).port;
            done();
        });
    });

    afterAll((done) => {
        server.close(() => {
            done();
        });
    });

    const ipSeenFor = (forwardedFor?: string): Promise<string> =>
        new Promise((resolve, reject) => {
            const req = httpRequest({ host: '127.0.0.1', port, path: '/ip', headers: forwardedFor ? { 'x-forwarded-for': forwardedFor } : {} }, (res) => {
                let body = '';
                res.on('data', (chunk: Buffer) => (body += chunk.toString()));
                res.on('end', () => resolve(body));
            });
            req.on('error', reject);
            req.end();
        });

    it('reads the comma-separated list, spaces aside, and defaults to loopback', () => {
        expect(parseTrustedProxies(' loopback , 10.0.10.0/24 ,')).toEqual(['loopback', '10.0.10.0/24']);
        expect(parseTrustedProxies(undefined)).toEqual(['loopback']);
    });

    it("takes the user's IP, not the proxy's", async () => {
        expect(await ipSeenFor('192.168.5.20')).toBe('192.168.5.20');
    });

    it('ignores what the user wrote in X-Forwarded-For themselves', async () => {
        expect(await ipSeenFor('1.1.1.1, 192.168.5.20')).toBe('192.168.5.20');
    });

    it('skips the trusted proxies of the chain', async () => {
        expect(await ipSeenFor('192.168.5.20, 10.0.10.3')).toBe('192.168.5.20');
    });

    it('is the proxy itself only when no proxy forwarded the user (nginx without X-Forwarded-For)', async () => {
        expect(await ipSeenFor()).toBe('127.0.0.1');
    });
});
