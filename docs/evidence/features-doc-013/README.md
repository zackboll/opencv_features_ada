# FEATURES-DOC-013 — official enhancer v0.1.9

**BLOCKED_UPSTREAM for advanced navigation; independently qualified migration retained.**
The candidate updates [PR #33](https://github.com/zackboll/opencv_features_ada/pull/33)
in place. The release-only profile is a usable documentation site; the failing
opt-ins are not enabled and no enhancer bytes or generated pages were patched.
Final reviewed commit/tree and hosted artifact identities belong in the PR,
not in a self-referential Git commit.

## Identities and release integrity

| Input | Commit | Tree |
| --- | --- | --- |
| Initially active local checkout (PR #31 branch, clean) | `7f2c3e805490188bad2120dd288a26b1309c3666` | `ee45007c53e40d02665f525cba92fc40272a8dbf` |
| Fresh `origin/main`, v0.1.0 | `7909c62d4a4a08b972de1da4b7a59ff02f01f1e8` | `1dd3fa20ed7786720c9f0d22d933d46fc788dd68` |
| Starting PR #33, v0.1.5 | `317f589d7c7ef14e639479a094141f1d2a6dceb3` | `b4f7b6b77e93162eecd407c0f78122a19f974a38` |
| Official v0.1.9 enhancer | `39198ef71aa15b1b237c26742cd2bcf98d1ba008` | `706f983f337fbb53949f264e2bad897f836d0610` |

PR #33 already contained the fetched main; no merge or rebase was needed.
PR #31 is open and differs in ORB/native behavior and documentation counts.
The intersection of changed paths relative to main was
`scripts/compare_gnatdoc_release.py` and `tests/documentation/test_enhancer_release.py`.
Neither the PR #31 versions nor its production and baseline changes were imported.

The [official release](https://github.com/zackboll/ada-gnatdoc-enhancer/releases/tag/v0.1.9)
is non-draft and non-prerelease, release ID 477662975. A fresh Git database
fetched annotated tag object `e48e4b8f02c42ed3467663ec6c54c20ae9a56373` and
verified its peeled commit/tree. The tag is unsigned. The release API digests,
downloaded bytes, complete `SHA256SUMS` set and the separate
[maintainer authorization](https://github.com/zackboll/ada-gnatdoc-enhancer/pull/41#issuecomment-7609501905)
agree. The upstream [merged-main run](https://github.com/zackboll/ada-gnatdoc-enhancer/actions/runs/48429834080)
reports success at the peeled commit. The provenance's historical
`publication_authorized: false` was not rewritten or treated as authorization.

[Release audit](release-audit.json): compared 3,557 provenance source records
with Git blob IDs, modes, lengths and digests; checked 1,866 regular sdist
members and all 59 official wheel members against provenance; matched all 53
package modules/assets across tagged source, wheel and sdist. The approved
installer independently checked all 58 hashed `RECORD` rows and the `RECORD`
self-entry, then installed only the official wheel (`--no-index --no-deps`).
Installed metadata, module and CLI reported `0.1.9`; installed member/launcher
identity and the hash-pinned `markdown-it-py` 3.0.0 / `mdurl` 0.1.2 were checked.
No locally rebuilt wheel was installed. The sdist was acquisition-audited, not
installed. The runtime installer continues to check the approved sdist digest
in the provenance and checksum set without fetching or executing the sdist.

## Reproduced native and published output

Linux: Alire 2.1.1, GNAT 16.1.0, GPRbuild 26.0.0 (Alire 26.0.1), GNATdoc
26.0.0 (20260415), Core 0.5.2 (`aa8a378ab614e9a5fc4f43765cd3ff1bbcf6a44d`),
OpenCV 4.10.0, g++ 14.2.0 and Python 3.13.5. Each native build used public
scope and leading comments; the strict source, anchor, coverage and warning
checks preceded enhancement. The native trees and empty warning logs matched
across both baselines and the independently regenerated candidate. Each
version passed dry-run immutability, `verify`, byte-idempotent re-enhancement,
and fresh-copy determinism.

| Metric | Main v0.1.0 | PR v0.1.5 | Candidate v0.1.9 |
| --- | ---: | ---: | ---: |
| Public packages / excluded internal units | 4 / 2 | 4 / 2 | 4 / 2 |
| Public declarations / native sections | 38 / 38 | 38 / 38 | 38 / 38 |
| Documented/rendered elements | 127/127 | 127/127 | 127/127 |
| Warnings / gaps | 0 / 0 | 0 / 0 | 0 / 0 |
| Local type links / external links | 47 / 0 | 47 / 0 | 47 / 0 |
| HTML pages / files / resolved references | 13 / 18 / 248 | 13 / 18 / 248 | 13 / 18 / 248 |

From v0.1.0 to v0.1.5, only the legacy filter label in the API shell, the
approved navigation script, and the presentation version/digests change
([exact comparison](comparison010-015.json)). From v0.1.5 to v0.1.9 without
opt-ins, only `enhancer_version` changes; the other 17 files match exactly
([exact comparison](comparison015-019.json)). The release-only configuration
keeps native package/declaration navigation, bookmarks, the package filter,
local type links, Ada declaration highlighting, the portal and all seven guides.

## Opt-in results and publication boundary

| Feature | Disposable official v0.1.9 probe | Published profile |
| --- | --- | --- |
| Full search | 49 unique destinations: 4/4 packages, 38/38 declarations, 7/7 guides. Separate masked/unmasked `Detect_And_Compute` entries; no private API destinations. | **BLOCKED_UPSTREAM**; native navigation filter retained |
| Specification navigation | Both schemas produce 42/42 spec destinations and reconstruct every complete `.ads` byte-for-byte. | **BLOCKED_UPSTREAM**; no source pages |
| Implementation navigation | Schema 2: package headers 4/4, 6/21 public callables; 15 conservative omissions. All 21 compiler body destinations independently identified. | **BLOCKED_UPSTREAM**; no body pages |
| Compiler-verified examples | Existing complete examples build and run. The official mapping generator refused the authentic Alire build with `UNSUPPORTED: external project closure`; the qualified Python Libadalang 26 binding was also unavailable locally. | Not qualified; no verified mapping or new example links |
| External Core links | Core public Pages is reachable (published enhancer v0.1.5), but the observed deployment is 33 commits ahead of the indexed Core 0.5.2 tag. No release-specific destination mapping verified against that published artifact. | Not qualified; no allowed hosts or URLs |

Search adds only the two indexed search assets (stylesheet/JSON) and changes
the API shell, router composition and manifest ([file diff](search-output-differences.json)).
The 42 API destinations match the separately tracked native anchor inventory;
search-result text does not expand the API inventory to private types or helpers.
The [search coverage](search-coverage.json) lists every destination. The
publication gate does **not** authorize the composed probe script.

All eight complete Ada files in [the source census](source-coverage.json) were
read and reviewed: the four top-level `opencv-features*.ads` and matching four
`.adb` files in `src/`. These exact SHA-256 identities were authorized **for
loopback qualification only**, not for public source publication. No internal
unit, generated file, third-party file or build artifact was staged for source
view. The reviewed specs include private completions; bodies include private
helpers and C-bridge call sites, not the private library units themselves.
Byte-exact reconstruction from highlighted code and sequential line IDs was
checked for every page. Source-view additions and native-page insertions are
listed separately for the [spec](spec-output-differences.json) and
[body](body-output-differences.json) profiles.

| Package | Spec destinations | Body package header | Body callable links |
| --- | ---: | ---: | ---: |
| Features | 14/14 | 1/1 | 2/9 |
| Correspondences | 4/4 | 1/1 | 0/1 |
| Matching | 13/13 | 1/1 | 2/5 |
| ORB | 11/11 | 1/1 | 2/6 |

The census lists every callable, its exact spec line, any emitted body line,
its omission code, and the GNAT ALI defining-token record. Both ORB
`Detect_And_Compute` overloads are intentionally unlinked by the enhancer
(`unsupported-or-unresolved-profile`); GNAT maps spec lines 109 and 135 to
body lines 163 and 171, respectively. These compiler facts were not used to
override lexical omissions. All six emitted callable destinations (including
the `Required_Norm` expression function and ordinary bodies such as `Close`)
agree with the corresponding ALI records.

The published guides have two Ada fences: `orb-extraction` uses the complete
`orb_synthetic.adb` and `binary-matching` uses `orb_match_synthetic.adb`.
The five Ada fences in the repository README (lines 70, 115, 148, 184 and 316)
are not site inputs. No other published Ada fence was found; the 38 native
Ada declaration snippets are API declarations, not example programs. Existing
guide-to-API links and declaration highlighting remain unchanged. Do not
substitute unverified name matches for compiler-selected overloads or treat
Core's live URLs as version-pinned just because a fragment resolves.

## Browser findings and reproduction

Chromium 156.0.8078.4 / Playwright 1.64.1 / Node 22.23.5. The published profile
passed [71/71 at root](final-root-browser.json), [71/71 under the project
prefix](final-prefix-browser.json), and [199/199 Pages assertions](final-pages-browser.json).
These cover desktop/mobile, light/dark, existing guides and portal,
package and declaration routing, JavaScript-disabled fallback, styles,
fragments and network/console checks. The local [Pages archive](final-pages-archive.json)
matched all 18 files; this is not a hosted upload result.

For either reproduction start from strict `_site`, the approved v0.1.9 venv,
and a clean enhancer checkout at the tagged commit. Each probe enables only
one feature and verifies the publication before Chromium runs:

```sh
# $venv and $enhancer are absolute paths; $tmp is a fresh temporary directory.
sh tests/documentation/prepare_opt_in_probe.sh search "$venv" "$enhancer" "$tmp/search"
sh tests/documentation/prepare_opt_in_probe.sh spec "$venv" "$enhancer" "$tmp/spec"
sh tests/documentation/prepare_opt_in_probe.sh body "$venv" "$enhancer" "$tmp/body"
mkdir "$tmp/http"
ln -s "$tmp/body/site" "$tmp/http/opencv_features_ada"
ln -s "$tmp/spec/site" "$tmp/http/spec"
ln -s "$tmp/search/site" "$tmp/http/search"
python3 -m http.server 8079 --bind 127.0.0.1 --directory "$tmp/http"
```

- **Source return:** open the Features API page at `Required_Norm`; click
  `View source` (schema 1), or `View specification` and `View body` (schema 2).
  Open the resulting `.ads.html#L100` or `.adb.html#L39` in a fresh tab.
  Line anchors, highlighting, Back/Forward and reload work with and without
  JavaScript. There is no visible source-to-API link; the schema-2 crosslinks
  go only between Ada source pages. Minimal failing profile: schema 1, with
  no bodies or search. Run `PAGES_URL=http://127.0.0.1:8079/spec/ node
  tests/documentation/test_source_navigation_browser.cjs`, or set
  `SOURCE_SCHEMA=2 PAGES_URL=http://127.0.0.1:8079/opencv_features_ada/` for
  schema 2. The script intentionally fails: [28/32](source-schema-1.json) and
  [52/60](source-schema-2.json); the only failures are missing return links.
  Representative [spec](schema-1-desktop-ads.png) and [body](schema-2-mobile-adb.png).
- **Search bookmark regression:** set `DOC_SEARCH_PROBE=1` and
  `DOC_URL=http://127.0.0.1:8079/search/api/index.html`, then run
  `node tests/documentation/test_enhanced_browser.cjs`. Open the existing
  `Detector` declaration bookmark (`?package=OpenCV.Features.ORB&declaration=`
  plus its native anchor). In the iframe `Detector` is in view, but the
  shell's `a[aria-current="location"]` is an empty link under hidden
  `#documentation-search-authority`; the visible tagged-type link loses the
  current-location marker. Turning off only `[search]` restores it. This is
  consistent with the unmodified router registering the hidden authority
  links before the visible tagged-type links. Both the [root
  probe](search-probe-root-browser.json) and [prefix probe](search-probe-prefix-browser.json)
  reproduce this (120/121); overloaded results, guide routing and corrupt-index
  rejection still pass. [Desktop light](light-desktop-search.png) and [mobile
  dark](dark-mobile-search.png) screenshots are of the unpublished probe.

Set `PLAYWRIGHT_MODULE` to Playwright 1.64.1 if it is not resolvable by Node.
Use `BROWSER_REPORT` and `DOC_SCREENSHOTS` to save results. No browser history
operation is counted as a substitute for the source return link.

## Local gates and rollback

- Repository integrity, script syntax and C/C++ profile/helper gates passed.
  Configuration: 141 cases, 140 passed and one opt-in skipped by default;
  separate real-Alire run: 4/4 including the opt-in.
- Documentation with real native/enhanced sites and end-to-end GNATdoc
  mutations: 108/108, including isolated search index coverage and tamper
  rejection. The release approval, installation and Pages mutation gates
  remain fail-closed. No test expectations were lowered.
- Native Linux build and AUnit: 67 registered, 67 executed, 67 passed;
  two installed-link tests passed. Production/fault ASan/UBSan native
  drivers against the actual shim and Core bridge passed. Both examples ran.
  Production paths are byte-identical to main. No local macOS/Windows claims.
- Reproduce the compatibility comparison with
  `scripts/compare_gnatdoc_release.py OLD015 NEW019 --compatibility --report OUT`;
  the same script without `--compatibility` compares v0.1.0 and v0.1.5.
  Use clean worktrees at the exact inputs above and separate venvs. Do not
  regenerate coverage/anchor allowances to make a comparison pass.
- Roll back with a normal revert of this PR's migration changes, or use
  `origin/main`'s approved v0.1.0 profile in a separate worktree. Restore the
  matching approval and enhanced-asset inventories together; create a new
  private venv and rerun strict generation, enhancement, browser and Pages
  checks. An old installed venv is not a substitute for a verified rollback.