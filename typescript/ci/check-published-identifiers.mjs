// The proto package re-exports the identifier messages of the ids package. A
// release tagged before the ids release it needs packs a range that resolves
// to an older ids, where new identifiers are undefined: importing still works
// and decoding throws. Install the archive as a consumer would, from the
// registry, and refuse it unless every re-exported identifier is defined.
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const archive = process.argv[2];
if (!archive) throw new Error("Usage: node ci/check-published-identifiers.mjs PROTO_ARCHIVE");
const consumer = realpathSync(mkdtempSync(join(tmpdir(), "proto-registry-consumer-")));
try {
  writeFileSync(join(consumer, "package.json"), '{ "private": true }\n');
  execFileSync(
    "npm",
    [
      "install",
      "--no-audit",
      "--no-fund",
      "--ignore-scripts",
      "--registry=https://registry.npmjs.org",
      resolve(archive),
    ],
    { cwd: consumer, stdio: ["ignore", "ignore", "inherit"], timeout: 120000 },
  );
  const module = join(
    consumer,
    "node_modules/@structured-id/proto/dist/generated/sid/v1/ids/ids.js",
  );
  const identifiers = Object.entries(await import(pathToFileURL(module).href));
  const missing = identifiers.filter(([, message]) => message === undefined).map(([name]) => name);
  if (identifiers.length === 0 || missing.length > 0) {
    throw new Error(
      `The published @structured-id/ids lacks ${missing.join(", ") || "every identifier"}: ` +
        "release it first, then release @structured-id/proto from a later commit",
    );
  }
  console.log(`Identifiers defined by the published dependency: ${identifiers.length}`);
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
