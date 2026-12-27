// An invitation is issued by the platform: a site asks with its signed
// request, and both the site's answer and the installation's carry the link
// and when it ends, so an application can tell its visitor in time.
import { describe, it, expect } from "vitest";
import { RegistrationInvitation } from "../src/generated/sid/v1/admin/enrollment.js";
import {
  IssuedRegistrationInvitation,
  IssueRegistrationInvitationRequest,
  RegistrationInvitationService,
} from "../src/generated/sid/v1/federation/registration_invitation.js";

const issued = {
  link: "https://sid.example.com/register#invitation=reference",
  expiresAt: { seconds: 1798434000n, nanos: 0 },
};

describe("sid.v1 registration invitations", () => {
  it("asks the platform to issue with the site's signed request", () => {
    expect(RegistrationInvitationService.methods.map((m) => m.name)).toEqual([
      "IssueRegistrationInvitation",
    ]);
    const request = { request: new Uint8Array([1, 2, 3]) };
    expect(
      IssueRegistrationInvitationRequest.fromBinary(
        IssueRegistrationInvitationRequest.toBinary(request),
      ),
    ).toEqual(request);
  });

  // An answer that lost the end would leave a visitor with a dead link and
  // no reason.
  it("keeps the link and its end in both answers", () => {
    expect(
      IssuedRegistrationInvitation.fromBinary(IssuedRegistrationInvitation.toBinary(issued)),
    ).toEqual(issued);
    expect(RegistrationInvitation.fromBinary(RegistrationInvitation.toBinary(issued))).toEqual(
      issued,
    );
  });
});
