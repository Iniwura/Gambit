# Assets and provenance inventory

This folder contains context and links, not a duplicate binary asset pack. It does not claim to include every sprite, model, texture, archive, audio file or local-only asset.

## Engineering branch entry points
- Browser game: index.html and src/main.ts
- Phaser visual modules imported by entrypoint: src/visual/arena and src/visual/characters
- Mode/UI code: src/blacksite/, src/training/, src/profile/, src/arena/, src/architecture/
- Contracts/evidence: fhe/contracts/, fhe/scripts/, fhe/deployments/
- Tests: tests/ and fhe/test/ (inspect actual tree and scripts).

Inspect repository tree and Git LFS pointers before assuming any binary is present. Source code is authority for what the build loads.

## R36 candidate
Branch design/arena-visual-track. Disclosure/UX review docs/R36_DISCLOSURE_UX_AND_REVIEW.md. README reports three animated textured operator models, 3D Arena/Academy/BLACKSITE/studio, local progression and disclosure UX tested offline. README says source archives were supplied separately; candidate is not merged into engineering branch or hosted as new game.

Before reuse, enumerate files and commit history; locate external archives; verify model formats, textures, animation clips, fonts, sound and licenses; compare with engineering branch; obtain explicit integration decision. Do not assume three models cover all six approved fighters or that 3D is final art direction.

Lurais/Verris, game references, screenshots and public skills are external references, not assets. Do not copy wholesale.

For each approved asset record path, format/dimensions, creator/provider, license/commercial permission, editable source/export command, game usage, animation metadata, hash/version and visual QA. Never add secrets, copyrighted music, copied art, unlicensed packs or assets that leak tactics.


## R36 source-asset availability audit — 30 November 2026

Read-only scan of `design/arena-visual-track` found 311 tracked paths. The media-extension scan found eight SVG review boards under `art-production/design-r03/review/`; it found no tracked GLB/GLTF/FBX/OBJ model files, raster texture files, audio files or font files. This does **not** prove no external archive exists; it proves the referenced source bytes are not in the tracked branch tree.

The R36 disclosure checkpoint references:
- Source ZIP SHA-256: `77b4d599e51b1eb68c4833c52229dac96eebaea137e67c73fa91cc806b452987`
- Standalone artifact SHA-256: `95f7423f941d9e08d505ab6d44445b36a5b8c5378589d3c50df5754c1215fa7e`

Neither exact archive was retrievable from this repository or the accessible Library search during this audit. Consequently, model formats, texture completeness, animation clips, font/audio rights, source editability, attribution and commercial permission are **NOT VERIFIED**. Do not merge, copy into production, or claim the three-model package is present until the exact bytes are recovered and hashed against these references.

Required next evidence: exact source ZIP and standalone build; full file inventory; per-asset creator/provider and license; proof of commercial use and redistribution rights; source/export instructions; model/texture/animation metadata; asset hashes; six-role coverage; runtime performance and visual QA. R36 remains a separate unapproved candidate.

