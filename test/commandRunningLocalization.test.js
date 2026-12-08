import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

const localeDirectories = await readdir(new URL("../_locales/", import.meta.url), {
  withFileTypes: true,
});

test("every locale defines the running command message and placeholder", async () => {
  for (const locale of localeDirectories.filter((entry) => entry.isDirectory())) {
    const messages = JSON.parse(
      await readFile(new URL(`../_locales/${locale.name}/messages.json`, import.meta.url), "utf8"),
    );
    const commandRunning = messages.commandRunning;

    assert.equal(typeof commandRunning?.message, "string", `${locale.name} has commandRunning`);
    assert.match(commandRunning.message, /\$COMMAND\$/, `${locale.name} names the running command`);
    assert.equal(
      commandRunning.placeholders?.command?.content,
      "$1",
      `${locale.name} uses the command substitution`,
    );
  }
});
