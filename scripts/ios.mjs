/**
 * Gets the iOS app ready in one step, in the right order:
 *
 *   npm run ios        check settings, build, copy into the iOS app, open Xcode
 *   npm run ios:run    the same, then launch it on a simulator you pick
 *
 * The iOS app runs a copy of the website taken when this runs, with the
 * Supabase settings baked in. Skipping a step is the usual reason the
 * simulator behaves differently from the browser.
 */
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const run = process.argv.includes("--run");
const step = (title) => console.log(`\n▸ ${title}`);
const fail = (message) => {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
};
const sh = (command) => execSync(command, { stdio: "inherit" });

// 1. The Supabase settings must be there, or sign-in and Ask can't work.
step("Checking Supabase settings");
const fromFile = existsSync(".env.local")
  ? Object.fromEntries(
      readFileSync(".env.local", "utf8")
        .split(/\r?\n/)
        .map((line) => line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/))
        .filter(Boolean)
        .map(([, key, value]) => [key, value])
    )
  : {};
const setting = (key) => process.env[key] || fromFile[key] || "";
const url = setting("NEXT_PUBLIC_SUPABASE_URL");
const anonKey = setting("NEXT_PUBLIC_SUPABASE_ANON_KEY");
if (!url || !anonKey) {
  fail(
    "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are missing.\n" +
      "  Create .env.local in this folder with both lines (copy it from the machine where the app works).\n" +
      "  Only these two public values go in it, never the service-role or AI keys."
  );
}
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) {
  fail(`NEXT_PUBLIC_SUPABASE_URL looks wrong: it should be https://<project>.supabase.co`);
}
console.log(`  OK: ${url}`);

// 2. Build the website with the current code.
step("Building the app");
sh("npm run build");

// Make sure the settings really made it into the build.
const chunks = join("out", "_next", "static", "chunks");
const baked = readdirSync(chunks, { recursive: true })
  .filter((f) => String(f).endsWith(".js"))
  .some((f) => readFileSync(join(chunks, String(f)), "utf8").includes(new URL(url).host));
if (!baked) fail("The build doesn't contain the Supabase address. Delete .next and out, then try again.");

// 3. Copy it into the iOS project.
step("Copying the build into the iOS app");
sh("npx cap sync ios");

// 4. Open Xcode, or launch straight on a simulator.
if (process.platform !== "darwin") {
  console.log("\n✓ Ready. Xcode only runs on a Mac: run this there to open or launch the app.");
} else if (run) {
  step("Launching on a simulator");
  sh("npx cap run ios");
} else {
  step("Opening Xcode (press ▶ to run on a simulator)");
  sh("npx cap open ios");
}
