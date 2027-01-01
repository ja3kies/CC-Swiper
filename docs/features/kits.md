# Kits vs Solo Packages

## Definition

A **kit** = multiple records (packages) that share an official page URL, OR whose official page title contains their individual titles.

### What makes a kit (provable evidence):

1. **Shared `cc-page` URL** — all records in the group have a link with `kind: "cc-page"` pointing to the **same** URL.  
   Example: 242 records all linked from `https://www.patreon.com/cw/serenitycc` → kit.

2. **Shared creator + shared page source** — all records have the same creator and their `cc-page` URLs come from the same domain (patreon.com, curseforge.com, tumblr.com).  
   Example: GegeSims has multiple kits, each identified by a different Patreon URL.

3. **Shared title prefix** — `title_prefix()` from `scripts/creator_coverage.py` returns the same non-empty prefix for 2+ records from the same creator, when no shared `cc-page` URL exists.  
   Example: If 3 records from the same creator all have titles starting with "Mayra Hair", they form a kit.

### What does NOT make a kit:

- Two packages with different creators, even if titles look similar.
- Packages from different creators sharing only generic words (hair, skin, etc.).
- Variants of the same model without a shared official page.

## Proof required

To claim a group is a kit, you must show **at least one** of the above:

- A screenshot or list of `cc-page` links all pointing to the same URL, **or**
- The creator name + page source domain common to all records, **or**
- The `title_prefix()` result is identical and non-empty for 2+ records from the same creator.

If none of the above can be proven, the records remain individual (solo) entries.

## Kit detection rule

Run `scripts/list_kits.py` — the script applies the above rules and returns a list of kits, each with:
- `creator`: the creator name
- `url`: the shared official page URL (or empty if identified by title prefix only)
- `count`: number of packages in the kit
- `method`: "shared-page" or "title-prefix"

Output shows kits grouped by `(creator, cc-page URL)` pairs with 2+ records.

### Example top kits from the current catalogue:

| Kits | Creator | Packages | Official page |
|------|---------|----------|--------------|
| 1 | Non identifié | 242 | `https://www.patreon.com/cw/serenitycc` |
| 2 | sims3melancholic | 80 | `https://www.patreon.com/sims3melancholic` |
| 3 | MB | 59 | `https://www.patreon.com/magicbot/posts/default-alpha-117517959` |
| 4 | Non identifié | 37 | `https://www.patreon.com/cw/sentate` |
| 5 | Non identifié | 32 | `https://www.patreon.com/cw/vyxated` |
| 6 | Andirz | 28 | `https://andirz.com/mod/better-pie-menu/` |
| 7 | Non identifié | 27 | `https://www.patreon.com/cw/PoppinSims` |
| 8 | Non identifié | 24 | `https://www.patreon.com/mmsims/posts/mmsims-eyelash-46907548` |
| 9 | Non identifié | 21 | `https://www.curseforge.com/sims4/mods/sul-sul-weather-app` |
| 10 | 77SUSHI | 20 | `https://www.curseforge.com/members/77sushi/projects` |

## Kit coverage

When a fiche (record) belongs to a proven kit:

- The fiche **rattaches** (attaches) to the kit's official page.
- A fiche without its own `cc-page` but that belongs to a proven kit **compte comme couverte** (counts as covered).
- Aucun rattachement sans preuve de page commune. Les cas douteux restent seuls et sont listés.

## Doubtful cases

Records that could not be grouped into a proven kit remain as individuals. The main group of doubtful cases (1 325 fiches nommées) should be reviewed individually — either a kit can be proven with additional evidence, or the record stays solo.

## Next steps

1. Records in proven kits → now have a page → counted as "with page CC".
2. The 1 325 doubtful cases → either resolved (new kit proven) or left as solo.
3. Regenerate with `scripts/sync.py` and run all checks.