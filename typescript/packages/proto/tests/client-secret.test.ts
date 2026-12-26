// A client keeps its registration when its secret is lost or its site is
// certified again: the secret is replaced by the client's identifier alone,
// and an update states a site's admission only when it carries one.
import { describe, it, expect } from "vitest";
import {
  ProjectService,
  RotateClientSecretRequest,
  UpdateClientRoleRequest,
} from "../src/generated/sid/v1/projects/projects.js";

describe("sid.v1 client secret and site admission", () => {
  it("replaces a secret by the client's identifier", () => {
    const request = RotateClientSecretRequest.create({ clientId: "site-b" });
    expect(
      RotateClientSecretRequest.fromBinary(RotateClientSecretRequest.toBinary(request)),
    ).toEqual({ clientId: "site-b" });
    expect(ProjectService.methods.map((m) => m.name)).toContain("RotateClientSecret");
  });

  // An update without an admission leaves the registered one; reading it as
  // an empty statement would make every other edit of a site's client fail.
  it("keeps an update without an admission apart from one that carries it", () => {
    const read = (message: UpdateClientRoleRequest) =>
      UpdateClientRoleRequest.fromBinary(UpdateClientRoleRequest.toBinary(message));
    const base = { clientId: "site-b", redirectUris: [], allowedScopes: [], grantTypes: [] };
    expect(read(base).participantAdmission).toBeUndefined();
    const statement = new Uint8Array([1, 2, 3]);
    expect(read({ ...base, participantAdmission: statement }).participantAdmission).toEqual(
      statement,
    );
  });
});
