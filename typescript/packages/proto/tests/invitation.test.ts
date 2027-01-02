// An application invites one receiver and gets its own data back with the user
// who accepted. It acts on what it reads, so nothing may be told differently
// from what it sent.
import { describe, it, expect } from "vitest";
import {
  AcceptedInvitation,
  CreateInviteRequest,
  EnrollmentService,
} from "../src/generated/sid/v1/admin/enrollment.js";

const sent = (request: CreateInviteRequest) =>
  CreateInviteRequest.fromBinary(CreateInviteRequest.toBinary(request));

describe("sid.v1 invitation data", () => {
  // Absent, empty and bytes that no text encoding keeps are three answers.
  it("returns the data as it was sent", () => {
    const largest = Uint8Array.from({ length: 4096 }, (_, at) => at % 256);
    for (const data of [
      {},
      { applicationPayload: new Uint8Array() },
      { applicationPayload: Uint8Array.of(0, 0xff, 0x80) },
      { applicationPayload: largest },
    ]) {
      const asked = sent(CreateInviteRequest.create(data));
      expect(asked.applicationPayload).toEqual(data.applicationPayload);
      const accepted = AcceptedInvitation.create({ subject: "s", ...data });
      const read = AcceptedInvitation.fromBinary(AcceptedInvitation.toBinary(accepted));
      expect(read.applicationPayload).toEqual(data.applicationPayload);
    }
  });
});

describe("sid.v1 invitation receiver", () => {
  // The same name can be held here and in the federation: the scope the
  // inviter stated must arrive, and no receiver must not become an empty one.
  it("keeps the scope the name was given in", () => {
    for (const to of [
      { oneofKind: "email", email: "kim@sid.example.com" },
      { oneofKind: "localUsername", localUsername: "kim" },
      { oneofKind: "federatedUsername", federatedUsername: "kim" },
    ] as const) {
      const asked = sent(CreateInviteRequest.create({ destination: { to } }));
      expect(asked.destination?.to).toEqual(to);
    }
    expect(sent(CreateInviteRequest.create()).destination).toBeUndefined();
  });

  // A caller that lost the answer repeats the command; without the key it
  // would invite, and mail, a second time.
  it("is created by a keyed command", () => {
    const method = EnrollmentService.methods.find((m) => m.name === "CreateInvite");
    expect((method?.options as Record<string, unknown>)["sid.v1.common.retry"]).toEqual({
      keyed: true,
    });
  });
});
