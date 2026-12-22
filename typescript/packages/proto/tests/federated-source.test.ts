// A federated record names the source it was admitted from, and login
// settings carry the reviewed revision and the installation's own labels
// for admitted organizations.
import { describe, it, expect } from "vitest";
import { Profile } from "../src/generated/sid/v1/identity/identity.js";
import {
  AdmittedSourceOrganizations,
  UpdateLoginSettingsRequest,
} from "../src/generated/sid/v1/admin/settings.js";

const org = { value: new Uint8Array(16).fill(7) };

describe("sid.v1 federated source and login settings revision", () => {
  // A Corporate source keeps its organization and the local label; a
  // Personal source carries no organization.
  it("round-trips a federated record's admitted source", () => {
    const corporate = Profile.create({
      federatedSource: {
        origin: { oneofKind: "corporateOrg", corporateOrg: org },
        localSourceName: "Acme branch",
      },
    });
    const read = Profile.fromBinary(Profile.toBinary(corporate));
    expect(read.federatedSource?.origin).toEqual({
      oneofKind: "corporateOrg",
      corporateOrg: org,
    });
    expect(read.federatedSource?.localSourceName).toBe("Acme branch");

    const personal = Profile.create({
      federatedSource: { origin: { oneofKind: "personal", personal: {} } },
    });
    const readPersonal = Profile.fromBinary(Profile.toBinary(personal));
    expect(readPersonal.federatedSource?.origin.oneofKind).toBe("personal");
    expect(readPersonal.federatedSource?.localSourceName).toBeUndefined();

    // A profile without a known source carries none.
    expect(Profile.fromBinary(Profile.toBinary(Profile.create())).federatedSource).toBeUndefined();
  });

  // A change names the revision it was decided on and the organizations
  // with their optional local names.
  it("round-trips the reviewed revision and admitted source names", () => {
    const request = UpdateLoginSettingsRequest.create({
      expectedRevision: 4n,
      admittedSourceOrganizations: AdmittedSourceOrganizations.create({
        organizations: [{ organization: org, name: "Acme branch" }, { organization: org }],
      }),
    });
    const read = UpdateLoginSettingsRequest.fromBinary(
      UpdateLoginSettingsRequest.toBinary(request),
    );
    expect(read.expectedRevision).toBe(4n);
    expect(read.admittedSourceOrganizations?.organizations.map((o) => o.name)).toEqual([
      "Acme branch",
      undefined,
    ]);
  });
});
