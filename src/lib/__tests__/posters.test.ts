import { posterUrl } from "@/lib/posters";

// A poster's address, from `reader_config()`'s domain and the series' path in
// the public `posters` bucket (D11 stores `<series id>/<uuid>.webp`).

const DOMAIN = "https://fwjrdzzdtshbqrfkgivd.supabase.co";
const PATH = "4f896e12-6a3b-4c7d-9e8f-0a1b2c3d4e5f/05258048-1a2b-4c3d-8e9f-a0b1c2d3e4f5.webp";

describe("posterUrl", () => {
  it("builds the public posters address", () => {
    expect(posterUrl(DOMAIN, PATH)).toBe(`${DOMAIN}/storage/v1/object/public/posters/${PATH}`);
  });

  it("never doubles the slash after a domain that ends in one", () => {
    expect(posterUrl(`${DOMAIN}/`, PATH)).toBe(`${DOMAIN}/storage/v1/object/public/posters/${PATH}`);
  });

  it("is null without a path or a domain, so Cover draws its placeholder", () => {
    expect(posterUrl(DOMAIN, null)).toBeNull();
    expect(posterUrl(DOMAIN, "")).toBeNull();
    expect(posterUrl(null, PATH)).toBeNull();
    expect(posterUrl("", PATH)).toBeNull();
  });
});
