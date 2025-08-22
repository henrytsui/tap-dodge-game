# Tap & Dodge

A hyper-casual mobile game where you tap left or right to dodge incoming obstacles.

## How to Play

1. Tap the left side of the screen to dodge obstacles coming from the right
2. Tap the right side of the screen to dodge obstacles coming from the left
3. Avoid obstacles - if you hit one or tap the wrong side, it's game over!
4. Try to achieve the highest score possible

## Features

- Simple one-touch controls
- Increasing difficulty as your score rises
- Local high score tracking
- Multiple character skins to unlock with external sprite assets
- Enhanced sprite loading system with validation and fallbacks
- Sound effects
- Responsive design that works on both mobile and desktop
- Git-based asset management with proper attribution

## Character Skins

### Original Characters (Procedural)
- **Circle** (default unlocked) - Classic circular character
- **Square** (unlock at 10 points) - Sturdy square shape
- **Triangle** (unlock at 25 points) - Sharp triangle design
- **Diamond** (unlock at 50 points) - Precious diamond form
- **Chameleon** (unlock at 100 points) - Master chameleon with spread appearance

### New Sprite-Based Characters
- **Knight** (unlock at 75 points) - Armored knight with strength and honor
- **Wizard** (unlock at 150 points) - Mystical wizard with magic sparkles
- **Archer** (unlock at 200 points) - Skilled archer with precision and agility
- **Robot** (unlock at 300 points) - Advanced robot with electric aura
- **Ninja** (unlock at 400 points) - Stealth ninja with shadow trail
- **Mage** (unlock at 500 points) - Powerful mage with rainbow aura

### Asset Information
- All sprites are CC0 licensed (Public Domain)
- External sprites load with automatic fallbacks to procedural generation
- Comprehensive validation ensures asset quality and performance

## How to Run

1. Clone or download this repository
2. Open `index.html` in a web browser
3. Start playing!

### Testing Sprite Assets

1. Open `test-sprite-assets.html` for comprehensive sprite system testing
2. Use `sprite-generator.html` to create custom sprites
3. Check asset loading and validation functionality

### Development Setup

```bash
# For local development with asset testing
python3 -m http.server 8080
# Then visit http://localhost:8080
```

## Sprite Assets System

This game features an advanced sprite asset management system:

### Key Features
- **External Asset Loading**: Load sprites from SVG/PNG files
- **Validation System**: Comprehensive asset integrity checking
- **Fallback Mechanisms**: Automatic fallback to procedural generation
- **Performance Monitoring**: Asset loading and validation metrics
- **License Compliance**: Automated license validation and attribution

### For Developers

See [SPRITE_ASSETS_SETUP.md](SPRITE_ASSETS_SETUP.md) for detailed documentation on:
- Adding new sprite assets
- Configuration options
- Testing procedures
- Performance optimization
- Troubleshooting guide

### Asset Sources
- Character sprites are either procedurally generated or loaded from external files
- All external assets follow CC0 licensing for maximum compatibility
- Attribution information is maintained in `assets/metadata/`

## How to Integrate Ads

The game includes stubs for ad integration that can be easily replaced with real SDK calls:

### Facebook Instant Games
- Replace `AdManager.showRewardedAd()` with `FBInstant.ads.showRewardedVideoAsync()`
- Replace `AdManager.showInterstitial()` with `FBInstant.ads.showInterstitialAsync()`

### Poki
- Replace `AdManager.showRewardedAd()` and `AdManager.showInterstitial()` with `PokiSDK.commercialBreak()`

### CrazyGames
- Follow CrazyGames SDK documentation for ad integration

### Android (AdMob)
- Use the AdMob SDK for Android integration

## How to Build for Platforms

### Facebook Instant Games
1. Package all files into a ZIP archive
2. Upload to Facebook Instant Games dashboard
3. Configure the game settings as needed

### Android
1. Use Cordova or Capacitor to wrap the game in a native Android app
2. Integrate AdMob SDK for ads
3. Build and publish to Google Play Store

## Project Structure

```
tap-dodge-game/
├── src/
│   ├── scenes/         # Game scenes (Boot, Game)
│   └── utils/          # Utility classes
│       ├── AssetLoader.js        # Sprite asset loading
│       ├── ValidationController.js # Asset validation
│       ├── SpritesheetLoader.js  # Enhanced spritesheet system
│       ├── skins.js              # Skin management
│       ├── sound.js              # Audio system
│       ├── storage.js            # Local storage
│       └── ads.js                # Ad integration stubs
├── assets/
│   ├── spritesheets/   # Character sprite files
│   ├── metadata/       # Asset attribution and metadata
│   └── definitions/    # Configuration files
├── test-*.html         # Testing and development files
└── index.html          # Main game entry point
```

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.