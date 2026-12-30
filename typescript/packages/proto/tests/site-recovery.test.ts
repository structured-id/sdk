// A recovered federation site carries the platform's record of what it
// accepted, its login settings wait for comparison with it, and only an
// explicit confirmation ends the wait.
import { describe, it, expect } from "vitest";
import { required, SiteId } from "@structured-id/ids";
import {
  HoldSiteCertificateRequest,
  SiteAdmissionReference,
} from "../src/generated/sid/v1/federation/site.js";
import {
  AdmissionComparisonReason,
  LoginSettings,
  UpdateLoginSettingsRequest,
} from "../src/generated/sid/v1/admin/settings.js";

const org = { value: new Uint8Array(16).fill(7) };
const site = SiteId.parse("0192f3a4-7c1e-7b2a-9d4e-3f5a6b7c8d01");
const ROOT = "https://login.sid.example.com/i/0123456789abcdef";
const SECOND = "https://login.sid.example.com/i/fedcba9876543210";

describe("sid.v1 site recovery", () => {
  // Each entry holds either the statement as published or the platform's
  // confirmed absence, never both and never neither once set.
  it("round-trips a reference with a statement and a confirmed absence", () => {
    const reference = SiteAdmissionReference.create({
      organization: org,
      site: site.toWire(),
      entries: [
        {
          mount: ROOT,
          accepted: { oneofKind: "statement", statement: new Uint8Array([1, 2, 3]) },
        },
        { mount: SECOND, accepted: { oneofKind: "none", none: {} } },
      ],
    });
    const request = HoldSiteCertificateRequest.create({
      certificate: new Uint8Array([0x30]),
      admissionReference: reference,
    });
    const read = HoldSiteCertificateRequest.fromBinary(
      HoldSiteCertificateRequest.toBinary(request),
    );
    expect(read.admissionReference?.organization).toEqual(org);
    expect(required(SiteId, read.admissionReference?.site).toString()).toBe(site.toString());
    expect(read.admissionReference?.entries[0]?.accepted).toEqual({
      oneofKind: "statement",
      statement: new Uint8Array([1, 2, 3]),
    });
    expect(read.admissionReference?.entries[1]?.accepted.oneofKind).toBe("none");
  });

  // The settings show why they wait and the platform's record per entry;
  // an entry without an accepted statement carries none.
  it("round-trips the comparison and the explicit confirmation", () => {
    const settings = LoginSettings.create({
      comparison: {
        reason: AdmissionComparisonReason.RECOVERED,
        entries: [
          {
            mount: ROOT,
            accepted: {
              revision: 7n,
              allowPersonalProfiles: true,
              allowForeignCorporateProfiles: false,
              admittedSourceOrganizations: [org],
            },
          },
          { mount: SECOND },
        ],
      },
    });
    const read = LoginSettings.fromBinary(LoginSettings.toBinary(settings));
    expect(read.comparison?.reason).toBe(AdmissionComparisonReason.RECOVERED);
    expect(read.comparison?.entries[0]?.accepted?.revision).toBe(7n);
    expect(read.comparison?.entries[0]?.accepted?.admittedSourceOrganizations).toEqual([org]);
    expect(read.comparison?.entries[1]?.accepted).toBeUndefined();
    // Settings that wait for nothing carry no comparison.
    expect(
      LoginSettings.fromBinary(LoginSettings.toBinary(LoginSettings.create())).comparison,
    ).toBeUndefined();

    const confirm = UpdateLoginSettingsRequest.create({
      confirmComparison: true,
      expectedRevision: 3n,
    });
    const readConfirm = UpdateLoginSettingsRequest.fromBinary(
      UpdateLoginSettingsRequest.toBinary(confirm),
    );
    expect(readConfirm.confirmComparison).toBe(true);
    expect(UpdateLoginSettingsRequest.create().confirmComparison).toBe(false);
  });
});
