// An installation asks whether what it was given at a sign-in still holds:
// the answer states a value and its confirmation apart, says when the copy
// named is not the approved one, or carries the source's own signed answer.
import { describe, it, expect } from "vitest";
import {
  CheckClaimFreshnessRequest,
  CheckClaimFreshnessResponse,
} from "../src/generated/sid/v1/federation/claim_freshness.js";
import {
  GetPlatformCaCrlRequest,
  GetPlatformCasRequest,
} from "../src/generated/sid/v1/federation/platform_ca.js";

const HANDLE = "0123456789abcdef0123456789abcdef";

const answered = (message: CheckClaimFreshnessResponse) =>
  CheckClaimFreshnessResponse.fromBinary(CheckClaimFreshnessResponse.toBinary(message)).answer;

describe("sid.v1 claim freshness", () => {
  it("round-trips the signed question with the issuer asked", () => {
    const request = CheckClaimFreshnessRequest.create({
      issuerHandle: HANDLE,
      request: new Uint8Array([1, 2, 3]),
    });
    const read = CheckClaimFreshnessRequest.fromBinary(
      CheckClaimFreshnessRequest.toBinary(request),
    );
    expect(read.issuerHandle).toBe(HANDLE);
    expect(read.request).toEqual(new Uint8Array([1, 2, 3]));
  });

  // A fact that is stale (false) stays distinct from one never disclosed
  // (absent): reading the second as the first would report a change nobody
  // made.
  it("keeps a stale fact apart from one that was not disclosed", () => {
    const answer = answered({
      answer: {
        oneofKind: "facts",
        facts: {
          claims: [
            { name: "email", valueCurrent: true, confirmationCurrent: false },
            { name: "given_name", valueCurrent: false },
          ],
        },
      },
    });
    if (answer.oneofKind !== "facts") throw new Error("expected facts");
    const [email, name] = answer.facts.claims;
    expect(email).toEqual({ name: "email", valueCurrent: true, confirmationCurrent: false });
    expect(name?.valueCurrent).toBe(false);
    expect(name?.confirmationCurrent).toBeUndefined();
  });

  it("round-trips another copy and a source's own signed answer", () => {
    expect(
      answered({
        answer: { oneofKind: "notTheApprovedCopy", notTheApprovedCopy: {} },
      }).oneofKind,
    ).toBe("notTheApprovedCopy");

    const signed = {
      statement: new Uint8Array([1]),
      signer: [new Uint8Array([0x30, 1]), new Uint8Array([0x30, 2])],
      sourceSite: [new Uint8Array([0x30, 3])],
    };
    expect(answered({ answer: { oneofKind: "signed", signed } })).toEqual({
      oneofKind: "signed",
      signed,
    });
  });
});

describe("sid.v1 platform CA set at a hosted issuer", () => {
  // The root route names no issuer.
  it("round-trips the issuer handle of the address read", () => {
    const set = GetPlatformCasRequest.create({ issuerHandle: HANDLE });
    expect(GetPlatformCasRequest.fromBinary(GetPlatformCasRequest.toBinary(set)).issuerHandle).toBe(
      HANDLE,
    );
    expect(GetPlatformCasRequest.create().issuerHandle).toBe("");

    const crl = GetPlatformCaCrlRequest.create({ generation: 4, issuerHandle: HANDLE });
    expect(GetPlatformCaCrlRequest.fromBinary(GetPlatformCaCrlRequest.toBinary(crl))).toEqual(crl);
  });
});
