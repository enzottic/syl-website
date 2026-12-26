export type Split = {
    name: string;
    day: string;
    currency: string;
    /** The most digits any amount in the link has, so every row shows the same number. */
    fractionDigits: number;
    /** Amounts are in ten-thousandths of the currency, so adding them up stays exact. */
    total: bigint;
    payerShare: bigint;
    shares: { id: string; name: string; amount: bigint }[];
};

export type SplitLink =
    | { status: 'missing' | 'invalid' | 'newer' }
    | { status: 'valid'; split: Split };

const VERSION = 1;
const MAX_URL_LENGTH = 8000;
const MAX_SHARES = 20;
const MAX_NAME_LENGTH = 200;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const AMOUNT_SCALE = 4;

/** The link comes from whoever sent it, so nothing in it can be trusted until it's checked. */
export function readSplitLink(url: string): SplitLink {
    const [, payload] = url.split(/#(.*)/s);
    if (!payload) return { status: 'missing' };
    if (url.length > MAX_URL_LENGTH) return { status: 'invalid' };

    try {
        const json = decodePayload(payload);
        if (Number.isInteger(json.v) && json.v !== VERSION) return { status: 'newer' };
        return { status: 'valid', split: parseSplit(json) };
    } catch {
        return { status: 'invalid' };
    }
}

export function formatAmount(
    amount: bigint,
    { currency, fractionDigits }: Pick<Split, 'currency' | 'fractionDigits'>
): string {
    const digits = amount.toString().padStart(AMOUNT_SCALE + 1, '0');
    const decimal = `${digits.slice(0, -AMOUNT_SCALE)}.${digits.slice(-AMOUNT_SCALE)}`;

    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits
    }).format(decimal as Intl.StringNumericLiteral);
}

export function formatDay(day: string): string {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
        new Date(day)
    );
}

function decodePayload(payload: string) {
    check(/^[\w.-]+$/.test(payload));
    // Syl adds periods because Messages cuts off links with long runs of letters and numbers.
    const base64 = payload.replaceAll('.', '').replaceAll('-', '+').replaceAll('_', '/');
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

function parseSplit(json: any): Split {
    check(json.v === VERSION);
    check(isUUID(json.id) && isName(json.n) && isDay(json.d) && isCurrency(json.c));
    check(Array.isArray(json.s) && json.s.length >= 1 && json.s.length <= MAX_SHARES);

    const total = parseAmount(json.t);
    const shares = json.s.map((share: any) => {
        check(isUUID(share.id) && isName(share.n));
        return { id: share.id.toLowerCase(), name: share.n, amount: parseAmount(share.a) };
    }) as Split['shares'];
    check(new Set(shares.map((share) => share.id)).size === shares.length);

    const payerShare = shares.reduce((rest, share) => rest - share.amount, total);
    check(payerShare > 0n);

    const amounts: string[] = [json.t, ...json.s.map((share: any) => share.a)];
    const fractionDigits = Math.max(...amounts.map((amount) => amount.split('.')[1]?.length ?? 0));

    return { name: json.n, day: json.d, currency: json.c, fractionDigits, total, payerShare, shares };
}

function parseAmount(value: unknown): bigint {
    const match = typeof value === 'string' && /^(\d+)(?:\.(\d{1,4}))?$/.exec(value);
    check(match);

    const [, whole, fraction = ''] = match;
    const amount = BigInt(whole + fraction.padEnd(AMOUNT_SCALE, '0'));
    check(amount > 0n);
    return amount;
}

function isUUID(value: unknown): value is string {
    return typeof value === 'string' && UUID.test(value);
}

function isName(value: unknown): value is string {
    if (typeof value !== 'string' || !value.trim()) return false;
    // Counts an emoji as one character, like Swift does.
    return [...new Intl.Segmenter().segment(value)].length <= MAX_NAME_LENGTH;
}

function isDay(value: unknown): value is string {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value);
    // Some browsers roll February 30 over to March instead of rejecting it.
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function isCurrency(value: unknown): value is string {
    if (typeof value !== 'string' || !/^[A-Z]{3}$/.test(value)) return false;
    return new Intl.DisplayNames('en', { type: 'currency', fallback: 'none' }).of(value) !== undefined;
}

function check(condition: unknown): asserts condition {
    if (!condition) throw new Error('Not a valid split link');
}
