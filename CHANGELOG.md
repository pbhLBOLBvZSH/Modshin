# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Adaptive multi-stage AutoPlay queue filler (similarity widening, random fallback, logging, interval triggers).
- Lyric animation modes and adjustable glow strength.
- Queue auto-added indicator icon (persists on active track).

### Changed
- Rebranded to Modshin (`productName`, artifact naming, appId).
- Expanded README with detailed feature docs & manual update instructions.

### Removed
- Automatic update mechanism and related settings UI (manual releases only).

### Internal
- Added multi-stage recommendation pipeline with concurrency guard and per-stage diagnostics.
