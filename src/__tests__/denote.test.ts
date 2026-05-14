import { describe, it, expect } from "vitest";
import { toKebabCase, sanitizeTag, generateFilename } from "../denote.js";

describe("toKebabCase", () => {
  it("converts spaces to hyphens", () => {
    expect(toKebabCase("Hello World")).toBe("hello-world");
  });

  it("converts underscores to hyphens", () => {
    expect(toKebabCase("hello_world")).toBe("hello-world");
  });

  it("removes special characters", () => {
    expect(toKebabCase("hello!@#world")).toBe("helloworld");
  });

  it("collapses multiple hyphens", () => {
    expect(toKebabCase("hello---world")).toBe("hello-world");
  });

  it("trims leading and trailing hyphens", () => {
    expect(toKebabCase("-hello-world-")).toBe("hello-world");
  });

  it("handles CJK characters", () => {
    expect(toKebabCase("你好世界")).toBe("你好世界");
  });

  it("returns empty string for all-special-char input", () => {
    expect(toKebabCase("!@#$%")).toBe("");
  });
});

describe("sanitizeTag", () => {
  it("lowercases and replaces spaces with hyphens", () => {
    expect(sanitizeTag("My Tag")).toBe("my-tag");
  });

  it("removes special characters", () => {
    expect(sanitizeTag("tag@name!")).toBe("tagname");
  });
});

describe("generateFilename", () => {
  const date = new Date("2026-05-14T15:30:45");

  it("generates filename with title, tags, and extension", () => {
    const fn = generateFilename("Meeting Notes", ["work", "project"], "org", date);
    expect(fn).toBe("20260514T153045--meeting-notes__work_project.org");
  });

  it("omits tag section when no tags", () => {
    const fn = generateFilename("My Note", [], "md", date);
    expect(fn).toBe("20260514T153045--my-note.md");
  });

  it("adds dot prefix to extension when missing", () => {
    const fn = generateFilename("Test", [], "org", date);
    expect(fn).toBe("20260514T153045--test.org");
  });

  it("does not double-dot extension", () => {
    const fn = generateFilename("Test", [], ".org", date);
    expect(fn).toBe("20260514T153045--test.org");
  });

  it("filters out empty tags after sanitization", () => {
    const fn = generateFilename("Title", ["", "valid", "!@#"], "org", date);
    expect(fn).toBe("20260514T153045--title__valid.org");
  });

  it("throws on empty title", () => {
    expect(() => generateFilename("!@#", [], "org", date)).toThrow("Title must contain");
  });

  it("handles Chinese title", () => {
    const fn = generateFilename("会议记录", ["工作"], "org", date);
    expect(fn).toBe("20260514T153045--会议记录__工作.org");
  });
});
