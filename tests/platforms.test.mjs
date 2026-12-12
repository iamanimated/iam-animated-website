import assert from "node:assert/strict";
import test from "node:test";

import { detectDesktopPlatform, isDesktopPlatform } from "../lib/store/platforms.ts";

test("suggests the operating system for common desktop browsers", () => {
    assert.equal(detectDesktopPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "windows");
    assert.equal(detectDesktopPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"), "macos");
    assert.equal(detectDesktopPlatform("Mozilla/5.0 (X11; Linux x86_64)"), "linux");
});

test("does not mistake mobile devices or Chromebooks for supported desktops", () => {
    assert.equal(detectDesktopPlatform("Mozilla/5.0 (Linux; Android 13)"), null);
    assert.equal(detectDesktopPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"), null);
    assert.equal(detectDesktopPlatform("Mozilla/5.0 (X11; CrOS x86_64 15000.0.0)"), null);
    assert.equal(detectDesktopPlatform("unknown"), null);
});

test("accepts only known download platform identifiers", () => {
    for (const platform of ["windows", "macos", "linux"]) assert.equal(isDesktopPlatform(platform), true);
    for (const platform of ["", "android", "../windows", "WINDOWS"]) assert.equal(isDesktopPlatform(platform), false);
});
