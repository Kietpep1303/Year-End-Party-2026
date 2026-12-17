// TRUST_PROXY as Express's 'trust proxy' setting: the proxies (loopback, an IP or a subnet, comma-separated) whose
// X-Forwarded-For is believed. Express then takes req.ip from the right of X-Forwarded-For, skipping these proxies, so it is
// the user's IP (written there by nginx) and not the IP of nginx or of the frontend that forwarded the request.
export const DEFAULT_TRUST_PROXY = 'loopback';

export function parseTrustedProxies(value: string | undefined): string[] {
    return (value ?? DEFAULT_TRUST_PROXY)
        .split(',')
        .map((proxy) => proxy.trim())
        .filter(Boolean);
}
