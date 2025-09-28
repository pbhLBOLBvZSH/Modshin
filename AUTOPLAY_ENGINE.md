# AutoPlay Recommendation Engine

The AutoPlay engine is a sophisticated multi-stage recommendation system that automatically fills your queue with relevant songs when tracks are running low.

## Overview

The engine uses a **weighted pipeline architecture** with configurable stages to balance different recommendation strategies, ensuring variety while maintaining musical coherence.

> **Note**: All percentages, weights, and numerical values shown in this document reflect the default configuration. These can be customized in the settings.

## How It Works

### 1. Trigger Conditions

The engine activates when:
- AutoPlay is enabled in settings
- Current queue has fewer songs ahead than the target count (default: 5)
- Minimum interval has passed since last attempt (configurable)
- No recommendation process is currently running

### 2. Pipeline Stages

The engine runs through multiple stages in order, each contributing songs based on their **weight** and **priority** (percentages shown are default values):

#### Stage 1: Similar with Artists (35% weight)
- **Strategy**: Find songs similar to recent tracks, respecting artist preferences
- **Seed**: Last 2 songs from queue
- **Max Songs**: ~7 songs (up to 14 if other stages fail)
- **Purpose**: Maintain musical coherence and style consistency

#### Stage 2: Similar (Broader) (25% weight) 
- **Strategy**: Similar songs without artist constraints
- **Seed**: Last song from queue
- **Max Songs**: ~5 songs (up to 10 if needed)
- **Purpose**: Expand variety while keeping musical similarity

#### Stage 3: Genre Match (20% weight)
- **Strategy**: Songs from similar genres
- **Seed**: Last 3 songs from queue  
- **Max Songs**: ~4 songs (up to 8 if needed)
- **Purpose**: Genre-based exploration and discovery

#### Stage 4: Artist Radio (15% weight, disabled by default)
- **Strategy**: More songs from current artists
- **Seed**: Current song
- **Max Songs**: ~3 songs (up to 6 if needed)
- **Purpose**: Deep dive into current artists' catalogs

#### Stage 5: Random from Genres (10% weight)
- **Strategy**: Random songs from current genres
- **Max Songs**: ~2 songs (up to 4 if needed)
- **Purpose**: Serendipitous discovery within familiar territory

#### Stage 6: Random Fallback (5% weight)
- **Strategy**: Pure random from library
- **Max Songs**: ~1 song (up to 2 if needed)
- **Purpose**: Last resort to fill queue

### 3. Weight System

#### How Weights Work
- **Proportional Allocation**: Each stage gets a percentage of needed songs based on its weight
- **Dynamic Scaling**: If a stage can't find enough songs, others can contribute more
- **Safety Multiplier**: Each stage can contribute up to `weight × 2` times the base allocation

#### Weight Calculation Example
For 20 songs needed (using default weights):
```
Similar with Artists (0.35): ~7 songs (max 14)
Similar Broader (0.25): ~5 songs (max 10)  
Genre Match (0.20): ~4 songs (max 8)
Random Fallback (0.05): ~1 song (max 2)
```

### 4. Quality Filters

Every recommended song passes through multiple quality filters:

#### Duration Filters
- **Min Duration**: Skip songs shorter than threshold (default: no limit)
- **Max Duration**: Skip songs longer than threshold (default: no limit)
- **Complete Tracks**: Avoid previews/samples under 30 seconds

#### Rating & Popularity Filters
- **Min Rating**: Only songs above user rating threshold
- **Min Play Count**: Only songs played at least X times
- **Avoid Recently Played**: Skip songs played in last 24 hours

#### Content Filters
- **Explicit Content**: Optional filtering of explicit tracks
- **Duplicate Prevention**: Avoid songs already in queue

#### Diversity & Balancing
- **Artist Balancing**: Limit consecutive songs from same artist (max 3)
- **Album Diversity**: Optional avoidance of duplicate albums
- **Recent Queue**: Consider last 10 songs for variety

### 5. Execution Flow

```
1. Check if AutoPlay should run
2. Calculate how many songs are needed
3. For each enabled stage (in order):
   a. Calculate stage allocation based on weight
   b. Execute stage-specific recommendation logic
   c. Apply quality filters to results
   d. Add unique songs to queue (up to stage limit)
   e. Update cumulative count
4. Stop when target reached or all stages exhausted
```

### 6. Configuration Options

#### Pipeline Settings
- **Target Count**: How many songs to keep ahead (default: 5)
- **Interval**: Minimum seconds between fill attempts (default: 0)
- **Overfetch Multiplier**: Request extra songs for filtering (default: 3x)

#### Stage Customization
- **Enable/Disable**: Turn individual stages on/off
- **Weights**: Adjust proportional contribution (0.0 - 1.0)
- **Order**: Change execution sequence
- **Parameters**: Fine-tune stage-specific behavior

#### Quality Controls
- **Duration Limits**: Set min/max song length
- **Rating Thresholds**: Filter by user ratings
- **Freshness**: Avoid recently played tracks
- **Artist Limits**: Control artist repetition
- **Content Filters**: Handle explicit content

## Benefits

### Musical Coherence
- **Smart Similarity**: Uses Navidrome's similarity algorithms
- **Progressive Broadening**: Starts narrow, expands gradually
- **Genre Awareness**: Respects musical boundaries

### Variety & Discovery
- **Multi-Strategy Approach**: Blends different recommendation types
- **Weighted Balance**: Prevents any single strategy from dominating
- **Serendipity**: Includes controlled randomness

### User Control
- **Configurable Weights**: Adjust recommendation "flavor"
- **Quality Filters**: Maintain listening standards
- **Performance Tuning**: Control frequency and batch size

### Reliability
- **Graceful Degradation**: Continues if stages fail
- **Duplicate Prevention**: Avoids queue repetition
- **Error Handling**: Logs issues without breaking playback

## Technical Implementation

The engine is implemented in `use-center-controls.ts` as part of the player controls hook, with configuration stored in the settings store. It integrates with:

- **Navidrome API**: For similarity and random song queries
- **Settings Store**: For user preferences and pipeline configuration  
- **Player Queue**: For adding recommended songs seamlessly
- **Toast System**: For user feedback on additions/errors

The system is designed to be both powerful and unobtrusive, running automatically in the background to ensure your music never stops flowing.