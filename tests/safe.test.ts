import { describe, expect, it } from "vitest";
import { cleanLine, cleanMultiline, isSafeImageFilename, safeImageFilename, safeInternalLink } from "@/lib/safe";

describe("isSafeImageFilename", () => {
  it.each(["lattafa-asad.jpg", "Rose_Velvet.v2.webp", "a.PNG", "x1.jpeg", "hero.avif"])("accepts %s", (name) => {
    expect(isSafeImageFilename(name)).toBe(true);
  });

  it.each([
    "../secret.jpg", "..jpg", "a..b.jpg", "folder/a.jpg", "folder\\a.jpg", "/etc/passwd",
    "https://evil.com/a.jpg", "a.svg", "a.html", "a.jpg?x=1", "a b.jpg", ".hidden.jpg", "",
    "javascript:alert(1).png", "a%2F..%2Fb.jpg", `${"a".repeat(120)}.jpg`,
  ])("rejects %j", (name) => {
    expect(isSafeImageFilename(name)).toBe(false);
  });

  it("safeImageFilename trims and returns null for unsafe/empty values", () => {
    expect(safeImageFilename("  ok.jpg ")).toBe("ok.jpg");
    expect(safeImageFilename("../x.jpg")).toBeNull();
    expect(safeImageFilename("")).toBeNull();
    expect(safeImageFilename(undefined)).toBeNull();
  });
});

describe("safeInternalLink", () => {
  it.each(["/", "/?tag=sale", "/product/lattafa-asad", "/?occasion=work,date_night&type=clone", "/#catalog"])(
    "accepts %s",
    (link) => {
      expect(safeInternalLink(link)).toBe(link);
    },
  );

  it.each([
    "https://evil.com", "http://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)",
    " javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,hi", "product/x", "/a b", "/<script>",
    "/\nhttps://x", "", `/${"a".repeat(250)}`,
  ])("rejects %j", (link) => {
    expect(safeInternalLink(link)).toBeNull();
  });
});

describe("customer text cleaning", () => {
  it("strips control and bidi characters and collapses whitespace on one line", () => {
    expect(cleanLine("  Sok\u0000 ‮dara\t\r\nKim  ", 60)).toBe("Sok dara Kim");
  });

  it("caps the length", () => {
    expect(cleanLine("x".repeat(100), 60)).toHaveLength(60);
  });

  it("keeps Khmer text and its zero-width spaces", () => {
    expect(cleanLine("សុខ​ដារា", 60)).toBe("សុខ​ដារា");
  });

  it("multiline keeps line breaks but limits blank lines", () => {
    expect(cleanMultiline("St 123\r\n\r\n\r\n\r\nNear market\u0007", 300)).toBe("St 123\n\nNear market");
  });
});
