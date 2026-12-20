// A confirmation without the value travels by the field's place alone: the
// review names it, the held presentation carries it and the browser returns
// it with its decision, each without a value or salt.
import { describe, it, expect } from "vitest";
import { ConsentDetails, SubmitConsentRequest } from "../src/generated/sid/v1/authn/auth_flow.js";
import { ClaimType } from "../src/generated/sid/v1/common/claims.js";

/** The email's place: its commitment and path, nothing that reveals it. */
const place = {
  name: "email",
  schemaVersion: "v1",
  commitment: new Uint8Array(32).fill(5),
  leafIndex: 1,
  siblings: [new Uint8Array(32).fill(6)],
};

describe("sid.v1 field inclusion", () => {
  // A reviewed confirmation carries its place and no value; a held
  // presentation carries the places of the confirmations it holds.
  it("round-trips a reviewed and a held confirmation by its place", () => {
    const details = ConsentDetails.create({
      root: new Uint8Array(32).fill(9),
      claims: [{ name: "email", type: ClaimType.ATTESTATION, inclusion: place }],
      presentation: { revision: 2n, root: new Uint8Array(32).fill(9), attested: [place] },
    });
    const read = ConsentDetails.fromBinary(ConsentDetails.toBinary(details));
    expect(read.claims[0]?.inclusion).toEqual(place);
    expect(read.claims[0]?.value).toBeUndefined();
    expect(read.presentation?.attested).toEqual([place]);
  });

  // The decision returns the places the browser checked.
  it("round-trips the places a decision returns", () => {
    const request = SubmitConsentRequest.create({ revision: 3n, attested: [place] });
    const read = SubmitConsentRequest.fromBinary(SubmitConsentRequest.toBinary(request));
    expect(read.attested).toEqual([place]);
  });
});
