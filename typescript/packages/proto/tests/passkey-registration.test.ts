// A passkey sign-in names no account at its finish, and a passkey
// registration can complete a pending sign-in: the fields a client reads
// for both survive the wire.
import { describe, it, expect } from "vitest";
import {
  MfaVerifyResponse,
  StepUpMethod,
  WebAuthnAuthenticationFinishRequest,
  WebAuthnRegistrationFinishResponse,
} from "../src/generated/sid/v1/authn/auth.js";

describe("sid.v1.authn passkey sign-in and registration", () => {
  it("finishes a passkey sign-in with the assertion alone", () => {
    const request = WebAuthnAuthenticationFinishRequest.create({
      credential: new Uint8Array([1, 2, 3]),
    });
    expect(Object.keys(request)).toEqual(["credential"]);
    expect(
      WebAuthnAuthenticationFinishRequest.fromBinary(
        WebAuthnAuthenticationFinishRequest.toBinary(request),
      ),
    ).toEqual(request);
  });

  // A registration that completed a pending sign-in names its session and
  // lifetime; one in the account's own session leaves both empty.
  it("round-trips the session a registration completed", () => {
    const completed = WebAuthnRegistrationFinishResponse.create({
      sessionId: { value: new Uint8Array(16).fill(7) },
      expiresIn: 3600n,
    });
    const read = WebAuthnRegistrationFinishResponse.fromBinary(
      WebAuthnRegistrationFinishResponse.toBinary(completed),
    );
    expect(read.sessionId).toEqual(completed.sessionId);
    expect(read.expiresIn).toBe(3600n);

    const own = WebAuthnRegistrationFinishResponse.fromBinary(
      WebAuthnRegistrationFinishResponse.toBinary(WebAuthnRegistrationFinishResponse.create()),
    );
    expect(own.sessionId).toBeUndefined();
    expect(own.expiresIn).toBeUndefined();
  });

  // A verified second factor that leaves only the registration names it as
  // the next step.
  it("round-trips the registration named as the next step", () => {
    const verified = MfaVerifyResponse.create({
      verified: true,
      enrollableFactors: [StepUpMethod.WEBAUTHN],
    });
    expect(MfaVerifyResponse.fromBinary(MfaVerifyResponse.toBinary(verified))).toEqual(verified);
  });
});
