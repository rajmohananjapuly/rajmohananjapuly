import { describe, expect, it } from "vitest";
import { parseVideoUrl, embedUrl, slugify, mediaTypeFor, formatBytes } from "./media";
import { projectSchema, categorySchema, homepageSchema } from "./validation";

describe("parseVideoUrl", () => {
  it("parses vimeo and youtube variants", () => {
    expect(parseVideoUrl("https://vimeo.com/1098479024")).toEqual({ kind: "vimeo", id: "1098479024" });
    expect(parseVideoUrl("https://www.youtube.com/watch?v=IVfHV8gTH0Q")).toEqual({ kind: "youtube", id: "IVfHV8gTH0Q" });
    expect(parseVideoUrl("https://youtu.be/IVfHV8gTH0Q")).toEqual({ kind: "youtube", id: "IVfHV8gTH0Q" });
    expect(parseVideoUrl("https://www.youtube.com/shorts/abc123def45")).toEqual({ kind: "youtube", id: "abc123def45" });
    expect(parseVideoUrl("https://example.com/x")).toBeNull();
    expect(parseVideoUrl("not a url")).toBeNull();
  });
  it("builds privacy-friendly embed urls", () => {
    expect(embedUrl({ kind: "youtube", id: "x1" }, true)).toContain("youtube-nocookie.com/embed/x1?autoplay=1");
    expect(embedUrl({ kind: "vimeo", id: "9" })).toContain("player.vimeo.com/video/9?title=0");
  });
});

describe("helpers", () => {
  it("slugifies", () => { expect(slugify("Gadar: Ek Prem Katha")).toBe("gadar-ek-prem-katha"); expect(slugify("  ")).toBe("untitled"); expect(slugify("Café Noir!")).toBe("cafe-noir"); });
  it("classifies mime types", () => { expect(mediaTypeFor("image/webp")).toBe("image"); expect(mediaTypeFor("video/mp4")).toBe("video"); expect(mediaTypeFor("application/pdf")).toBe("other"); });
  it("formats bytes", () => { expect(formatBytes(512)).toBe("512 B"); expect(formatBytes(7637367)).toBe("7.3 MB"); });
});

describe("validation", () => {
  it("accepts a minimal project and rejects bad slugs/urls", () => {
    expect(projectSchema.safeParse({ title: "Berlin", slug: "berlin" }).success).toBe(true);
    expect(projectSchema.safeParse({ title: "Berlin", slug: "Bad Slug" }).success).toBe(false);
    expect(projectSchema.safeParse({ title: "Berlin", slug: "berlin", vimeo_url: "https://youtube.com/watch?v=1" }).success).toBe(false);
    const r = projectSchema.safeParse({ title: "Berlin", slug: "berlin", year: "", short_description: "", vimeo_url: "" });
    expect(r.success && r.data.year === null && r.data.short_description === null && r.data.vimeo_url === null).toBe(true);
  });
  it("validates categories and homepage ids", () => {
    expect(categorySchema.safeParse({ name: "Films", slug: "films" }).success).toBe(true);
    expect(homepageSchema.safeParse({ featured_project_ids: ["not-a-uuid"] }).success).toBe(false);
    expect(homepageSchema.safeParse({ featured_project_ids: ["11111111-1111-1111-1111-111111111111"] }).success).toBe(true);
  });
});
