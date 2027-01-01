// The pages an application serves itself. An edit that does not mention them
// must stay distinct from one that removes them: the second ends every link
// still to be sent to them.
import { describe, it, expect } from "vitest";
import {
  Application,
  UpdateApplicationRequest,
} from "../src/generated/sid/v1/projects/projects.js";
import { PublicUiSettings } from "../src/generated/sid/v1/ui/public_settings.js";

const sent = (request: UpdateApplicationRequest) =>
  UpdateApplicationRequest.fromBinary(UpdateApplicationRequest.toBinary(request));

describe("sid.v1 application pages", () => {
  it("tells an edit that leaves the pages from one that removes them", () => {
    const renamed = sent(UpdateApplicationRequest.create({ name: "Shop" }));
    expect(renamed.pages).toBeUndefined();
    const removed = sent(UpdateApplicationRequest.create({ pages: {} }));
    expect(removed.pages).toBeDefined();
    expect(removed.pages?.frontendUrl).toBe("");
  });

  it("tells an application without pages from one that serves some", () => {
    expect(Application.fromBinary(new Uint8Array()).pages).toBeUndefined();
    const own = Application.create({
      pages: { frontendUrl: "https://shop.example.com", passwordResetPath: "/reset/new" },
    });
    const read = Application.fromBinary(Application.toBinary(own));
    expect(read.pages?.passwordResetPath).toBe("/reset/new");
    expect(read.pages?.signInPath).toBe("");
  });
});

describe("sid.v1 passkey pages", () => {
  // A page offers its passkey button as a link only when the answer names one.
  it("tells where a passkey works from an answer that names no page", () => {
    expect(PublicUiSettings.fromBinary(new Uint8Array()).passkeyPages).toBeUndefined();
    const elsewhere = PublicUiSettings.create({
      passkeyPages: { signInUrl: "https://sid.example.com/account/login" },
    });
    const read = PublicUiSettings.fromBinary(PublicUiSettings.toBinary(elsewhere));
    expect(read.passkeyPages?.signInUrl).toBe("https://sid.example.com/account/login");
  });
});
