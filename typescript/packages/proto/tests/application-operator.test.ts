// Who operates an application decides whether its users are asked for consent,
// so an edit that does not mention it must stay distinct from one that
// withdraws it.
import { describe, it, expect } from "vitest";
import {
  Application,
  UpdateApplicationRequest,
} from "../src/generated/sid/v1/projects/projects.js";

const sent = (request: UpdateApplicationRequest) =>
  UpdateApplicationRequest.fromBinary(UpdateApplicationRequest.toBinary(request));

describe("sid.v1 application operator", () => {
  it("tells an edit that leaves the operator from one that withdraws it", () => {
    const renamed = sent(UpdateApplicationRequest.create({ name: "Payroll" }));
    expect(renamed.operatedByOrganization).toBeUndefined();
    const withdrawn = sent(UpdateApplicationRequest.create({ operatedByOrganization: false }));
    expect(withdrawn.operatedByOrganization).toBe(false);
  });

  it("reads an application stated nothing about as an outside one", () => {
    expect(Application.fromBinary(new Uint8Array()).operatedByOrganization).toBe(false);
    const own = Application.create({ operatedByOrganization: true });
    expect(Application.fromBinary(Application.toBinary(own)).operatedByOrganization).toBe(true);
  });
});
