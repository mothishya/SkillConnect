import { describe, expect, test } from "vitest";
import { capitalize, fileSize, initials, localInputToISO, timeAgo } from "../utils/format";

describe("format utils", () => {
  test("initials", () => {
    expect(initials("Asha Rao")).toBe("AR");
    expect(initials("")).toBe("?");
  });
  test("timeAgo", () => {
    expect(timeAgo(new Date())).toBe("just now");
    expect(timeAgo(new Date(Date.now() - 5 * 60000))).toBe("5m ago");
  });
  test("localInputToISO converts local time to an ISO instant", () => {
    const iso = localInputToISO("2030-01-15T10:30");
    expect(new Date(iso).getTime()).toBe(new Date("2030-01-15T10:30").getTime());
  });
  test("misc", () => {
    expect(capitalize("expert")).toBe("Expert");
    expect(fileSize(2 * 1024 * 1024)).toBe("2.0 MB");
  });
});
