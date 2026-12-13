# Golden Walnut Wiki Verification

Primary source: https://stardewvalleywiki.com/Golden_Walnut
Supporting geography: https://stardewvalleywiki.com/Ginger_Island
Official image inventory: https://stardewvalleywiki.com/Category:Golden_Walnut_Location_images

Last source review: 2026-12-13.

## Verified aggregate facts
- 130 collectable walnuts.
- Five walnuts from general Ginger Island fishing.
- Five from eligible one-time farm harvests, five from mussel nodes.
- The volcano's independent random rewards comprise five rock drops, five monster drops, five metal crate drops, one common chest, and one rare chest (17 total).
- Two bushes in the volcanic lava-river side passage and two at the Forge.
- One guaranteed walnut from fishing in the Southeast starfish tide pool, distinct from the island-wide fishing pool.
- Frog rewards: 5 each for melon, wheat, garlic, with crops left standing until shown, in order.
- 116 walnuts unlock every parrot upgrade; purchase history and lifetime collection must be tracked separately.
- Island Trader access costs ten walnuts **after the island farmhouse is purchased**, as confirmed by https://stardewvalleywiki.com/Island_Trader (a nuance not explicit in the main walnut reward table).
- Mermaid puzzle requires rain and the resort; flute block click counts 2/11/9/5/7 (or 1/10/8/4/6).
- Pirate Cove darts requires a dry even-numbered day after 8 PM; up to three awards.

## Current tracker data status
- 69 ledger entries covering exactly 130 walnuts. Some adjacent individual bushes are modeled as separate entries for independent completion, while the Wiki combines them in a row.
- 54 entries have an associated **official Wiki file-page reference inferred from the file names and descriptions**. These references are not embedded screenshots and do not prove tile-perfect marker coordinates.
- The main and four regional maps still use third-party image URLs, not redistributed files.
- **No fixed-location marker coordinates are yet verified.** Source records contain legacy `pos` values from early prototyping; these MUST NOT be presented as accurate map positions. The app deliberately does not render those values.
- Screenshots and map files on the Wiki may be copyright-protected and licensed for use on the Wiki alone. Referencing a Wiki file page does not authorize republishing its image in the app.

## Required verification before releasing exact markers
1. Inspect the full-resolution regional map and the specific official Walnut-location image together.
2. Confirm each spot's exact tile/pixel on the proper regional map (including inside/outside buildings and hidden paths).
3. Store a separately reviewed normalized position, source page, and revision note.
4. Add regression tests to ensure only reviewed positions render as pins. Never reuse the old synthetic `pos` values.
5. Verify on iPhone, particularly clusters, marker reachability, and zoom/pan.
