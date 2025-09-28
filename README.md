<img src="assets/icons/icon.png" alt="Modshin logo" title="Modshin" align="right" height="60px" width="60px" />

# Modshin Fork

This fork (Modshin) adds experimental features (all optional & toggleable) and uses manual release builds (auto-updates removed):

> 📖 **Technical Documentation**: For detailed information about the AutoPlay recommendation engine architecture, see [`AUTOPLAY_ENGINE.md`](AUTOPLAY_ENGINE.md)

### Advanced AutoPlay Recommendation Engine
- **Multi-Stage Pipeline**: A weighted recommendation system that intelligently balances different music discovery strategies:
  - **Stage 1: Similar with Artists** (35% weight) - Maintains musical coherence with artist preference awareness
  - **Stage 2: Similar (Broader)** (25% weight) - Expands variety while preserving musical similarity  
  - **Stage 3: Genre Match** (20% weight) - Genre-based exploration and discovery
  - **Stage 4: Artist Radio** (15% weight) - Deep dive into current artists' catalogs (optional)
  - **Stage 5: Random from Genres** (10% weight) - Serendipitous discovery within familiar territory
  - **Stage 6: Random Fallback** (5% weight) - Last resort to ensure continuous playback

- **Intelligent Quality Filtering**: Advanced filtering system for optimal recommendations:
  - Duration constraints (min/max song length)
  - Rating thresholds and play count requirements
  - Recently played avoidance (configurable timeframe)
  - Artist balancing to prevent over-representation
  - Album diversity controls and explicit content filtering
  - Complete track verification (avoids previews/samples)

- **Configurable Weight System**: Fully customizable stage weights allow you to tune the "flavor" of recommendations:
  - Proportional allocation based on stage weights
  - Dynamic scaling when stages can't find enough songs
  - Safety multiplier (up to 2x base allocation) for reliable queue filling

- **Smart Queue Management**: 
  - Maintains configurable trailing buffer of unplayed songs
  - Deduplication against entire queue history
  - Auto-added songs marked with "radio" icon indicators
  - Concurrency protection prevents overlapping recommendation calls

- **Performance & User Experience**:
  - Interval-based background filling plus manual triggers
  - Detailed console logging for diagnostics and tuning
  - Toast notifications for additions/errors (independently toggleable)  
  - Graceful degradation when recommendation sources fail

### Lyrics & Visual Experience
- Customizable Lyric Animation Styles: none | scale | chars | karaoke (future extensibility).
- Lyric Glow Strength: user-controlled intensity (0.0–1.0) with very high multi-layer text-shadows for vibrant glow.

### Feedback & Diagnostics
- Success/Error Toast Controls: independently toggle toasts for AutoPlay additions and fetch failures.
- Detailed Console Logging: stage-by-stage recommendation diagnostics and broaden attempts.

### Visualizer & Legacy Retention
- Legacy expanded visualizer retained (bar graph / gradient / modes) until upstream achieves parity.

### Comprehensive Settings Integration
All new options are organized under the dedicated Modshin section with full configurability:

#### AutoPlay Engine Settings
```
autoPlay (boolean) - Master toggle for recommendation engine
autoPlayTargetCount (number) - How many songs to keep ahead (default: 5)
autoPlayOverfetch (number) - Multiplier for fetching extra songs (default: 3)
autoPlayIntervalSeconds (number) - Background fill interval (0 = manual only)
autoPlayRecommendationSampleSize (number) - Recent songs used for recommendations

// Pipeline Stage Configuration
autoPlayPipelineStages (array) - Full stage configuration with:
  - enabled/disabled toggles for each stage
  - customizable weights (0.0-1.0)
  - execution order control
  - per-stage parameters (fetch multipliers, seed strategies, etc.)

// Quality Filtering Controls
autoPlayMinDuration / autoPlayMaxDuration (seconds) - Song length constraints
autoPlayMinRating / autoPlayMinPlayCount (number) - Quality thresholds
autoPlayAvoidRecentlyPlayed (boolean) - Skip recently heard tracks
autoPlayRecentlyPlayedHours (number) - Recency timeframe (default: 24)
autoPlayAllowExplicit (boolean) - Handle explicit content
autoPlayRequireCompleteTracks (boolean) - Avoid previews/samples
autoPlayBalanceArtists (boolean) - Prevent artist over-representation
autoPlayMaxSameArtist (number) - Max consecutive tracks per artist (default: 3)
autoPlayAvoidDuplicateAlbums (boolean) - Album diversity control

// User Experience
autoPlayShowAddToast / autoPlayShowErrorToast (boolean) - Toast notifications
```

#### Visual & Audio Enhancement Settings  
```
lyricAnimationStyle (string) - Animation options: none | scale | chars | karaoke
lyricGlowStrength (0-1 float) - Neon glow intensity control
visualizer / visualizerColorMode / visualizerFreqScale / visualizerMode - Legacy visualizer
```

#### Quick Start Guide
1. **Enable AutoPlay**: Toggle in Modshin Settings or use the center controls icon
2. **Configure Basic Settings**:
   - Set target count (how many songs to keep ahead, default: 5)
   - Adjust interval (0 = manual triggers only, >0 = background filling)
   - Set overfetch multiplier if recommendations often dedupe to 0
3. **Customize Recommendation Flavor**: 
   - Adjust stage weights to prefer certain recommendation types
   - Enable/disable specific stages (e.g., turn on Artist Radio for deeper artist exploration)
   - Configure quality filters (duration, rating, recency constraints)
4. **Fine-tune Experience**:
   - Set artist balancing limits to control repetition
   - Configure toast notifications for feedback
   - Adjust lyric glow strength for visual enhancement


### Advanced Configuration & Troubleshooting

**Common Issues:**
- **"Added 0" repeatedly**: Increase `autoPlayOverfetch`, check quality filter constraints, ensure library variety
- **Too much randomness**: Increase weights for similarity stages, reduce random stage weights
- **Artist over-representation**: Lower `autoPlayMaxSameArtist`, enable artist balancing
- **Poor quality recommendations**: Tighten duration/rating filters, increase minimum play count

**Performance Tuning:**
- **Background vs. Manual**: Set interval to 0 for manual-only, or 30+ seconds for background filling
- **Memory considerations**: Lower target count and overfetch if experiencing performance issues  
- **Diagnostic logging**: Monitor console output to understand stage performance and tune accordingly

**Customization Tips:**
- **Genre focus**: Increase Genre Match stage weight, decrease random weights
- **Artist exploration**: Enable Artist Radio stage, increase its weight
- **Discovery balance**: Adjust Similar stages vs. Random stages based on preference
- **Quality control**: Use rating/play count filters to maintain listening standards

> **Technical Note**: The engine uses a weighted pipeline with graceful degradation. Each stage contributes proportionally, with dynamic scaling when sources are exhausted. See `AUTOPLAY_ENGINE.md` for detailed technical documentation.px" />

Screenshots:

<img src="https://raw.githubusercontent.com/pbhLBOLBvZSH/Modshin/development/imgs/modshin1.png" width="80%"/>
<img src="https://raw.githubusercontent.com/pbhLBOLBvZSH/Modshin/development/imgs/modshin2.png" width="80%"/>
<img src="https://raw.githubusercontent.com/pbhLBOLBvZSH/Modshin/development/imgs/modshin3.png" width="80%"/>

---

# Feishin

  <p align="center">
    <a href="https://github.com/jeffvli/feishin/blob/main/LICENSE">
      <img src="https://img.shields.io/github/license/jeffvli/feishin?style=flat-square&color=brightgreen"
      alt="License">
    </a>
      <a href="https://github.com/jeffvli/feishin/releases">
      <img src="https://img.shields.io/github/v/release/jeffvli/feishin?style=flat-square&color=blue"
      alt="Release">
    </a>
    <a href="https://github.com/jeffvli/feishin/releases">
      <img src="https://img.shields.io/github/downloads/jeffvli/feishin/total?style=flat-square&color=orange"
      alt="Downloads">
    </a>
  </p>
  <p align="center">
    <a href="https://discord.gg/FVKpcMDy5f">
      <img src="https://img.shields.io/discord/922656312888811530?color=black&label=discord&logo=discord&logoColor=white"
      alt="Discord">
    </a>
    <a href="https://matrix.to/#/#sonixd:matrix.org">
      <img src="https://img.shields.io/matrix/sonixd:matrix.org?color=black&label=matrix&logo=matrix&logoColor=white"
      alt="Matrix">
    </a>
  </p>

---

Rewrite of [Sonixd](https://github.com/jeffvli/sonixd).

## Features

- [x] MPV player backend
- [x] Web player backend
- [x] Modern UI
- [x] Scrobble playback to your server
- [x] Smart playlist editor (Navidrome)
- [x] Synchronized and unsynchronized lyrics support
- [ ] [Request a feature](https://github.com/jeffvli/feishin/issues) or [view taskboard](https://github.com/users/jeffvli/projects/5/views/1)

## Screenshots

<a href="https://raw.githubusercontent.com/jeffvli/feishin/development/media/preview_full_screen_player.png"><img src="https://raw.githubusercontent.com/jeffvli/feishin/development/media/preview_full_screen_player.png" width="49.5%"/></a> <a href="https://raw.githubusercontent.com/jeffvli/feishin/development/media/preview_album_artist_detail.png"><img src="https://raw.githubusercontent.com/jeffvli/feishin/development/media/preview_album_artist_detail.png" width="49.5%"/></a> <a href="https://raw.githubusercontent.com/jeffvli/feishin/development/media/preview_album_detail.png"><img src="https://raw.githubusercontent.com/jeffvli/feishin/development/media/preview_album_detail.png" width="49.5%"/></a> <a href="https://raw.githubusercontent.com/jeffvli/feishin/development/media/preview_smart_playlist.png"><img src="https://raw.githubusercontent.com/jeffvli/feishin/development/media/preview_smart_playlist.png" width="49.5%"/></a>

## Getting Started

### Desktop (recommended)

Download the latest Modshin desktop build from this fork's Releases (or build locally). Automatic update checks have been intentionally removed—pull new versions manually. It supports both the MPV and web player backends, plus built-in lyrics fetching.

#### macOS Notes

If you're using a device running macOS 12 (Monterey) or higher, [check here](https://github.com/jeffvli/feishin/issues/104#issuecomment-1553914730) for instructions on how to remove the app from quarantine.

For media keys to work, you will be prompted to allow Feishin to be a Trusted Accessibility Client. After allowing, you will need to restart Feishin for the privacy settings to take effect.

### Web and Docker

Visit [https://feishin.vercel.app](https://feishin.vercel.app) to use the hosted web version of Feishin. The web client only supports the web player backend.

Feishin is also available as a Docker image. The images are hosted via `ghcr.io` and are available to view [here](https://github.com/jeffvli/feishin/pkgs/container/feishin). You can run the container using the following commands:

```bash
# Run the latest version
docker run --name feishin -p 9180:9180 ghcr.io/jeffvli/feishin:latest

# Build the image locally
docker build -t feishin .
docker run --name feishin -p 9180:9180 feishin
```

#### Docker Compose

To install via Docker Compose use the following snippit. This also works on Portainer.

```yaml
services:
    feishin:
        container_name: feishin
        image: 'ghcr.io/jeffvli/feishin:latest'
        environment:
            - SERVER_NAME=jellyfin # pre defined server name
            - SERVER_LOCK=true # When true AND name/type/url are set, only username/password can be toggled
            - SERVER_TYPE=jellyfin # navidrome also works
            - SERVER_URL= # http://address:port
            - PUID=1000
            - PGID=1000
            - UMASK=002
            - TZ=America/Los_Angeles
        ports:
            - 9180:9180
        restart: unless-stopped
```

### Configuration

1. Upon startup you will be greeted with a prompt to select the path to your MPV binary. If you do not have MPV installed, you can download it [here](https://mpv.io/installation/) or install it using any package manager supported by your OS. After inputting the path, restart the app.

2. After restarting the app, you will be prompted to select a server. Click the `Open menu` button and select `Manage servers`. Click the `Add server` button in the popup and fill out all applicable details. You will need to enter the full URL to your server, including the protocol and port if applicable (e.g. `https://navidrome.my-server.com` or `http://192.168.0.1:4533`).

- **Navidrome** - For the best experience, select "Save password" when creating the server and configure the `SessionTimeout` setting in your Navidrome config to a larger value (e.g. 72h).
    - **Linux users** - The default password store uses `libsecret`. `kwallet4/5/6` are also supported, but must be explicitly set in Settings > Window > Passwords/secret score.

3. _Optional_ - If you want to host Feishin on a subpath (not `/`), then pass in the following environment variable: `PUBLIC_PATH=PATH`. For example, to host on `/feishin`, pass in `PUBLIC_PATH=/feishin`.

4. _Optional_ - To hard code the server url, pass the following environment variables: `SERVER_NAME`, `SERVER_TYPE` (one of `jellyfin` or `navidrome`), `SERVER_URL`. To prevent users from changing these settings, pass `SERVER_LOCK=true`. This can only be set if all three of the previous values are set.

## FAQ

### MPV is either not working or is rapidly switching between pause/play states

First thing to do is check that your MPV binary path is correct. Navigate to the settings page and re-set the path and restart the app. If your issue still isn't resolved, try reinstalling MPV. Known working versions include `v0.35.x` and `v0.36.x`. `v0.34.x` is a known broken version.

### What music servers does Feishin support?

Feishin supports any music server that implements a [Navidrome](https://www.navidrome.org/), [Jellyfin](https://jellyfin.org/), or [OpenSubsonic compatible](https://opensubsonic.netlify.app/) API.

- [Navidrome](https://github.com/navidrome/navidrome)
- [Jellyfin](https://github.com/jellyfin/jellyfin)
- [OpenSubsonic](https://opensubsonic.netlify.app/) compatible servers, such as...
    - [Airsonic-Advanced](https://github.com/airsonic-advanced/airsonic-advanced)
    - [Ampache](https://ampache.org)
    - [Astiga](https://asti.ga/)
    - [Funkwhale](https://www.funkwhale.audio/)
    - [Gonic](https://github.com/sentriz/gonic)
    - [LMS](https://github.com/epoupon/lms)
    - [Nextcloud Music](https://apps.nextcloud.com/apps/music)
    - [Supysonic](https://github.com/spl0k/supysonic)
    - [Qm-Music](https://github.com/chenqimiao/qm-music)
    - More (?)

### I have the issue "The SUID sandbox helper binary was found, but is not configured correctly" on Linux

This happens when you have user (unprivileged) namespaces disabled (`sysctl kernel.unprivileged_userns_clone` returns 0). You can fix this by either enabling unprivileged namespaces, or by making the `chrome-sandbox` Setuid.

```bash
chmod 4755 chrome-sandbox
sudo chown root:root chrome-sandbox
```

Ubunutu 24.04 specifically introduced breaking changes that affect how namespaces work. Please see https://discourse.ubuntu.com/t/ubuntu-24-04-lts-noble-numbat-release-notes/39890#:~:text=security%20improvements%20 for possible fixes.

## Development

Built and tested using Node `v23.11.0`.

This project is built off of [electron-vite](https://github.com/alex8088/electron-vite)

- `pnpm run dev` - Start the development server
- `pnpm run dev:watch` - Start the development server in watch mode (for main / preload HMR)
- `pnpm run start` - Starts the app in production preview mode
- `pnpm run build` - Builds the app for desktop
- `pnpm run build:electron` - Build the electron app (main, preload, and renderer)
- `pnpm run build:remote` - Build the remote app (remote)
- `pnpm run build:web` - Build the standalone web app (renderer)
- `pnpm run package` - Package the project
- `pnpm run package:dev` - Package the project for development
- `pnpm run package:linux` - Package the project for Linux
- `pnpm run package:mac` - Package the project for Mac
- `pnpm run package:win` - Package the project for Windows
- `pnpm run publish:linux` - Publish the project for Linux
- `pnpm run publish:linux-arm64` - Publish the project for Linux ARM64
- `pnpm run publish:mac` - Publish the project for Mac
- `pnpm run publish:win` - Publish the project for Windows
- `pnpm run typecheck` - Type check the project
- `pnpm run typecheck:node` - Type check the project with tsconfig.node.json
- `pnpm run typecheck:web` - Type check the project with tsconfig.web.json
- `pnpm run lint` - Lint the project
- `pnpm run lint:fix` - Lint the project and fix linting errors
- `pnpm run i18next` - Generate i18n files

## Translation

This project uses [Weblate](https://hosted.weblate.org/projects/feishin/) for translations. If you would like to contribute, please visit the link and submit a translation.

## License

[GNU General Public License v3.0 ©](https://github.com/jeffvli/feishin/blob/dev/LICENSE)
