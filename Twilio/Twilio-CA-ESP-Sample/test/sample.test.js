/*
 * This program and the accompanying materials are made available and may be used, at your option, under either:
 * - Eclipse Public License v2.0, available at https://www.eclipse.org/legal/epl-v20.html, OR
 * - Apache License, version 2.0, available at http://www.apache.org/licenses/LICENSE-2.0
 *
 * SPDX-License-Identifier: EPL-2.0 OR Apache-2.0
 *
 * Copyright Contributors to the Zowe Project.
 *
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { after, test } = require("node:test");

const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "twilio-esp-")));
after(() => fs.rmSync(temp, { recursive: true, force: true }));

// Keep the sample's local settings and output out of the tests.
const output = path.join(temp, "output");
process.env.NODE_CONFIG_DIR = temp;
process.env.NODE_CONFIG = "{}";
fs.writeFileSync(path.join(temp, "default.json"), JSON.stringify({
  templates: path.join(__dirname, "../templates/"),
  zos_src: { local: { folder: output + path.sep } },
  jcl: { jobcard: { accounting: "TEST" }, dsn: { files: ["JCL"] } },
  twilio: { accountSid: "ACtest", authToken: "test", originPhone: "from", targetPhone: "to" }
}));

test("render fills in the job card in the JCL template", () => {
  require("../env_scripts/lib/render");
  const job = fs.readFileSync(path.join(output, "IEFBR14T.jcl"), "utf8");
  assert.match(job, /^\/\/IEFBR14T JOB \(TEST\)/);
});

test("sendSMS passes the configured numbers and message to Twilio", (t) => {
  const { Twilio } = require("twilio");
  const request = t.mock.method(Twilio.prototype, "request", async () => ({
    statusCode: 201, body: { sid: "test" }
  }));
  require("../env_scripts/lib/twilio-notification").sendSMS("Job completed");
  const { Body, From, To } = request.mock.calls[0].arguments[0].data;
  assert.deepEqual([Body, From, To], ["Job completed", "from", "to"]);
});

const timeout = 10000;
const interval = 200;
test("watch requests an upload when a JCL file changes", { timeout }, async (t) => {
  const cwd = process.cwd();
  const home = process.env.HOME;
  process.chdir(temp);
  // Nodemon also loads event commands from the user's home directory.
  process.env.HOME = path.join(temp, "home");
  fs.mkdirSync(process.env.HOME);
  t.after(() => {
    process.chdir(cwd);
    if (home === undefined) delete process.env.HOME;
    else process.env.HOME = home;
  });
  fs.writeFileSync("nodemon.json", JSON.stringify({ legacyWatch: true, stdin: false, runOnChangeOnly: true }));
  const nodemon = require("nodemon");
  fs.mkdirSync(output, { recursive: true });
  const file = path.join(output, "TEST.jcl");
  fs.writeFileSync(file, "initial");
  const upload = new Promise(resolve => {
    t.mock.method(require("../env_scripts/lib/executeCommand"), "executeCommand", async command => {
      resolve(command);
      return "Mock upload";
    });
  });
  require("../env_scripts/lib/watch");
  // Repeat the change until nodemon has started its file watcher.
  const timer = setInterval(() => fs.appendFileSync(file, "change"), interval);
  t.after(() => {
    clearInterval(timer);
    nodemon.reset();
    process.stdin.pause();
  });
  const command = await upload;
  clearInterval(timer);
  // Let the nodemon child process end before the assertion.
  // On Windows, a child process that still runs locks the temporary directory.
  await new Promise(resolve => nodemon.once("exit", resolve));
  // On Windows, nodemon changes the drive letter to lowercase.
  const normalize = text => process.platform === "win32" ? text.toLowerCase() : text;
  assert.equal(normalize(command), normalize("npm run upload " + file));
});
