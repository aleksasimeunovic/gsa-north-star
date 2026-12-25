# What GSA can know without AI

Every claim on screen, checked on 25 December 2026 against one question: could an ordinary system say this by comparing records, measuring shapes or running a fixed rule? Where it couldn't, the claim changed. How far each registry can supply this in practice is for the ministry to confirm.

| What GSA says | How, without AI | Confidence | Changed in round 33 |
|---|---|---|---|
| Your account closed, a new one in your name | The bank's notice to the farm register, matched on his ID | Needs an agreement with the bank | No |
| 41 cattle last year, 38 in the registry; 3 pigs; 14 cows calved; 9 inseminations | Counts in the animal registry against last year's application | High as logic; no source found that the animal registry already feeds eAgrar | No |
| Bought parcel, in your name since 12 February | Parcels under his ID in the land registry, minus the ones he declared last year; the date and the way he acquired it are fields of the entry | High | Named "Bought parcel" and shown as area and date, not as a sentence |
| Dedovina isn't in your name | Owner on the entry is not the applicant | High. "Late father" has to come from what he declared before, not from a guess | No |
| 0.12 ha road strip | The land map's road shape laid over his field, area measured | High | No |
| Overlap with a neighbour's field | Two declared shapes laid over each other | High | No |
| Building and yard on the bought parcel | The land registry's own entry for land under and around a building | Medium: the entry can be missing or old. Finding a house on a photo would need machine learning | Yes. It no longer says the photo shows it |
| Farmland outline when adding a field | The land map's own outline | High | Yes. It no longer says GSA drew it from the photo |
| Part of Velika njiva looks different | A vegetation index per pixel, compared inside one field against a threshold | High as "looks different", never as a crop | Says only that, with the photo's date |
| Stayed green all winter | The same index over the winter's photos, above a threshold | High | No |
| The suggested line between two crops | The border between the two groups of pixels, simplified to a few points | **Lowest.** Works on a clean two-tone field, fails on patchy ones. Then there is no suggestion and he starts from a straight line | Labelled "Suggested from the photo" |
| The photo of the receipt is too blurry | A sharpness measure when he uploads it. Reading the amount would need text recognition | High for blur | Yes. It no longer says GSA couldn't read the amount |
| Which incentives fit | Fixed rules: he has cows that calved, arable land, inseminations | High | "Why it may fit your farm" instead of "Why GSA recommends it" |
| The estimate, areas, snapping, who acts next, every sentence | Multiplication, geometry, a status, templates filled with values | High | No |

## If someone asks "isn't this AI?"

No part of the journey depends on it. The satellite checks are the kind EU paying agencies already run: the area monitoring system in Regulation (EU) 2021/2116. The one claim to defend with care is the suggested line, and the design already treats it as a guess: confirm it, move it or reject it.

Sources: [Regulation (EU) 2021/2116](https://eur-lex.europa.eu/eli/reg/2021/2116/oj/eng) · [Copernicus on the NDVI processing chain for paying agencies](https://dataspace.copernicus.eu/node/599) · [FAO on eAgrar's link to GeoSerbia and eCadastre](https://sfcs.fao.org/investment-centre/latest/news/detail/serbia-s-efforts-to-digitally-transform-its-land-administration-systems-are-paying-off/en)
