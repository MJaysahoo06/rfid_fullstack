# TODO - Remove commented-out lines in MessTrack_v3_fixed

- [ ] Gather all source files under `MessTrack_v3_fixed/src` that contain comment markers.
- [ ] Remove ONLY commented-out lines:
  - `// ...` (line comments)
  - `{/* ... */}` (JSX comments)
  - `/* ... */` blocks that are pure comments
- [ ] Preserve any functional comments that are embedded in strings/regex (avoid removing `http://`, `//# sourceMappingURL` etc.).
- [x] Run a search again to confirm there are no remaining comment markers in `MessTrack_v3_fixed/src` (excluding generated/vendor files).
- [ ] Optional: run frontend build/lint if available.


