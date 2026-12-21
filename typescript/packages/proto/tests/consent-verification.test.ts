// A review tells a bare value from a verified value by what the request
// asks, and an entry connection states what its issuer registered the
// client as.
import { describe, it, expect } from "vitest";
import { ConsentDetails } from "../src/generated/sid/v1/authn/auth_flow.js";
import { ClaimType } from "../src/generated/sid/v1/common/claims.js";
import {
  CreateEntryConnectionRequest,
  EntryClientRegistration,
} from "../src/generated/sid/v1/federation/entry.js";

describe("sid.v1 consent verification and entry registration", () => {
  // The same DATA claim reviewed as a bare value and as a verified value.
  it("round-trips whether a value is asked with its verification", () => {
    const details = ConsentDetails.create({
      claims: [
        { name: "email", type: ClaimType.DATA, requiresVerification: true },
        { name: "phone", type: ClaimType.DATA },
      ],
    });
    const read = ConsentDetails.fromBinary(ConsentDetails.toBinary(details));
    expect(read.claims.map((c) => [c.name, c.requiresVerification])).toEqual([
      ["email", true],
      ["phone", false],
    ]);
  });

  // The registration travels with the connection's other fields.
  it("round-trips an entry connection's client registration", () => {
    const request = CreateEntryConnectionRequest.create({
      clientId: "site",
      clientRegistration: EntryClientRegistration.FEDERATION_SITE,
      enabled: true,
    });
    const read = CreateEntryConnectionRequest.fromBinary(
      CreateEntryConnectionRequest.toBinary(request),
    );
    expect(read.clientRegistration).toBe(EntryClientRegistration.FEDERATION_SITE);
    expect(read.enabled).toBe(true);
  });
});
