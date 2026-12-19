// A federated entry carries its site's signed disclosure request in the OIDC
// `claims` parameter, a held disclosure is presented at its own step, and a
// client's ID token algorithm is one shared enum: the fields a client reads
// for each survive the wire.
import { describe, it, expect } from "vitest";
import { OAuth2AuthorizeRequest } from "../src/generated/sid/v1/authn/auth.js";
import {
  AuthorizationStep,
  ConsentDetails,
  FlowState,
} from "../src/generated/sid/v1/authn/auth_flow.js";
import { IdTokenSigningAlgorithm } from "../src/generated/sid/v1/common/id_token.js";
import { ClientRoleSettings } from "../src/generated/sid/v1/projects/projects.js";

describe("sid.v1 claims request and held presentation", () => {
  // The `claims` parameter is the JSON object exactly as sent; a request
  // without it leaves it absent.
  it("round-trips the OIDC claims request parameter", () => {
    const claims = JSON.stringify({
      id_token: { sid_presentation: { essential: true, sid_disclosure: { payload: "e30" } } },
    });
    const request = OAuth2AuthorizeRequest.create({ clientId: "site", claims });
    const read = OAuth2AuthorizeRequest.fromBinary(OAuth2AuthorizeRequest.toBinary(request));
    expect(read.claims).toBe(claims);
    const bare = OAuth2AuthorizeRequest.fromBinary(
      OAuth2AuthorizeRequest.toBinary(OAuth2AuthorizeRequest.create({ clientId: "site" })),
    );
    expect(bare.claims).toBeUndefined();
  });

  // A review awaiting only a presentation names that step and the held
  // disclosure's openings; the presented step reads back as itself.
  it("round-trips a held disclosure awaiting its presentation", () => {
    const root = new Uint8Array(32).fill(9);
    const details = ConsentDetails.create({
      step: AuthorizationStep.AWAITING_PRESENTATION,
      presentation: {
        revision: 2n,
        root,
        shared: [
          {
            name: "email",
            schemaVersion: "v1",
            value: new TextEncoder().encode("alice@sid.example.com"),
            salt: new Uint8Array(32).fill(3),
            leafIndex: 1,
            siblings: [new Uint8Array(32).fill(4)],
          },
        ],
      },
    });
    const read = ConsentDetails.fromBinary(ConsentDetails.toBinary(details));
    expect(read.step).toBe(AuthorizationStep.AWAITING_PRESENTATION);
    expect(read.presentation).toEqual(details.presentation);

    const presented = FlowState.fromBinary(
      FlowState.toBinary(FlowState.create({ step: AuthorizationStep.PRESENTED })),
    );
    expect(presented.step).toBe(AuthorizationStep.PRESENTED);
  });

  // The algorithm agreed at client role creation is the shared enum.
  it("round-trips the ID token algorithm a client role agrees", () => {
    const settings = ClientRoleSettings.create({
      idTokenSignedResponseAlg: IdTokenSigningAlgorithm.EDDSA,
    });
    const read = ClientRoleSettings.fromBinary(ClientRoleSettings.toBinary(settings));
    expect(read.idTokenSignedResponseAlg).toBe(IdTokenSigningAlgorithm.EDDSA);
  });
});
