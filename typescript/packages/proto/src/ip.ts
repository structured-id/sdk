/**
 * The checked reading of `sid.v1.common.IpAddress` and its text for display.
 * The message carries one IP host address as data: 4 bytes for IPv4 or 16
 * for IPv6 in network order, the length giving the family. An absent field
 * means the address is unknown or was not recorded.
 */
import type { IpAddress } from "./generated/sid/v1/common/types.js";

/** An address's family, as the message's length gives it. */
export type IpFamily = "ipv4" | "ipv6";

/** An address read from its message: the family and a copy of its octets. */
export interface CheckedIpAddress {
  readonly family: IpFamily;
  /** 4 octets for IPv4, 16 for IPv6, in network order. */
  readonly octets: Uint8Array;
}

/** A message whose value is not 4 or 16 bytes. Names the length only. */
export class IpAddressError extends Error {
  constructor(readonly length: number) {
    super(`an IP address is 4 or 16 bytes, not ${length}`);
    this.name = "IpAddressError";
  }
}

/** The address `message` carries, or `IpAddressError` for another length. */
export function readIpAddress(message: IpAddress): CheckedIpAddress {
  const { length } = message.value;
  // A copy into a plain Uint8Array: a Buffer's own slice would share memory.
  if (length === 4) return { family: "ipv4", octets: Uint8Array.from(message.value) };
  if (length === 16) return { family: "ipv6", octets: Uint8Array.from(message.value) };
  throw new IpAddressError(length);
}

/**
 * The address of an optional field: an absent message stays absent (unknown
 * or unrecorded); a present one is read as `readIpAddress` reads it.
 */
export function optionalIpAddress(message: IpAddress | undefined): CheckedIpAddress | undefined {
  return message === undefined ? undefined : readIpAddress(message);
}

/** The message carrying `address`. */
export function toIpAddress(address: CheckedIpAddress): IpAddress {
  return { value: Uint8Array.from(address.octets) };
}

/** Dotted-decimal text of 4 octets. */
function dotted(octets: Uint8Array): string {
  return Array.from(octets).join(".");
}

/** Whether 16 octets are an IPv4-mapped IPv6 address (RFC 4291 section 2.5.5.2). */
function isMapped(octets: Uint8Array): boolean {
  for (let i = 0; i < 10; i++) if (octets[i] !== 0) return false;
  return octets[10] === 0xff && octets[11] === 0xff;
}

/**
 * RFC 5952 text of 16 octets: lowercase hexadecimal groups without leading
 * zeros, the longest run of two or more zero groups (the first of equal
 * runs) shortened to `::`. An IPv4-mapped address is written
 * `::ffff:a.b.c.d` (RFC 5952 section 5); it stays IPv6.
 */
function ipv6Text(octets: Uint8Array): string {
  if (isMapped(octets)) return `::ffff:${dotted(octets.subarray(12))}`;
  const groups: number[] = [];
  for (let i = 0; i < 16; i += 2) groups.push((octets[i]! << 8) | octets[i + 1]!);
  let bestStart = -1;
  let bestLength = 1;
  for (let i = 0; i < 8;) {
    if (groups[i] !== 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < 8 && groups[j] === 0) j++;
    if (j - i > bestLength) {
      bestStart = i;
      bestLength = j - i;
    }
    i = j;
  }
  const hex = (g: number) => g.toString(16);
  if (bestStart < 0) return groups.map(hex).join(":");
  const head = groups.slice(0, bestStart).map(hex).join(":");
  const tail = groups
    .slice(bestStart + bestLength)
    .map(hex)
    .join(":");
  return `${head}::${tail}`;
}

/** The text an address is shown as: dotted IPv4, or RFC 5952 IPv6. */
export function ipAddressText(address: CheckedIpAddress): string {
  return address.family === "ipv4" ? dotted(address.octets) : ipv6Text(address.octets);
}

/**
 * The 4 octets of a dotted IPv4 text, each in decimal without a leading zero
 * (RFC 6943 section 3.1.1: other notations are read differently by different
 * programs), or undefined.
 */
function ipv4Octets(text: string): number[] | undefined {
  const parts = text.split(".");
  if (parts.length !== 4) return undefined;
  if (!parts.every((p) => /^(0|[1-9][0-9]{0,2})$/.test(p) && Number(p) <= 255)) return undefined;
  return parts.map(Number);
}

/** The 16 octets of an IPv6 text (RFC 4291 section 2.2), or undefined. */
function ipv6Octets(text: string): number[] | undefined {
  const halves = text.split("::");
  if (halves.length > 2) return undefined;
  const octets = halves.map((half, i) => {
    if (half === "") return [];
    const groups = half.split(":");
    const out: number[] = [];
    for (const [j, group] of groups.entries()) {
      if (group.includes(".")) {
        // An IPv4 tail stands for the last two groups of the address.
        const tail = ipv4Octets(group);
        if (!tail || i !== halves.length - 1 || j !== groups.length - 1) return undefined;
        out.push(...tail);
      } else if (/^[0-9a-f]{1,4}$/i.test(group)) {
        const value = parseInt(group, 16);
        out.push(value >> 8, value & 0xff);
      } else {
        return undefined;
      }
    }
    return out;
  });
  const [head, tail] = octets;
  if (!head) return undefined;
  if (halves.length === 1) return head.length === 16 ? head : undefined;
  // `::` stands for at least one zero group.
  if (!tail || head.length + tail.length > 14) return undefined;
  return [...head, ...new Array<number>(16 - head.length - tail.length).fill(0), ...tail];
}

/**
 * The host address `text` names, such as one typed into a filter, or
 * undefined when it is not exactly one: a network, a port, an IPv6 zone or a
 * host name is none. Surrounding spaces are ignored.
 */
export function parseIpAddress(text: string): CheckedIpAddress | undefined {
  const trimmed = text.trim();
  const four = ipv4Octets(trimmed);
  if (four) return { family: "ipv4", octets: Uint8Array.from(four) };
  const six = ipv6Octets(trimmed);
  return six && { family: "ipv6", octets: Uint8Array.from(six) };
}
