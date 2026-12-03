// Pins the SF Symbol names TypeScript accepts to SF Symbols 4.2, the set
// iOS 16.4 (expo-symbols' floor, and so the app's) draws. A symbol from a
// later release fails typecheck instead of drawing nothing on an older
// iPhone. `sf-symbols-typescript` reads this override (D16, Part C).
import "sf-symbols-typescript";

declare module "sf-symbols-typescript" {
  interface Overrides {
    SFSymbolsVersion: "4.2";
  }
}
