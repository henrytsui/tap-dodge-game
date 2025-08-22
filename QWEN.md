# Qwen Code Context for "Tap & Dodge" Game

## Project Overview

This is a hyper-casual HTML5 game called "Tap & Dodge" built with Phaser 3. The game features simple one-touch controls where players tap the left or right side of the screen to dodge incoming obstacles. The game includes features like increasing difficulty, local high score tracking, multiple character skins to unlock, sound effects, and responsive design.

The game is designed to work on both mobile and desktop browsers and includes stubs for ad integration that can be easily replaced with real SDK calls for platforms like Facebook Instant Games, Poki, CrazyGames, and Android (AdMob).

## Project Structure

- `index.html`: Main HTML file that loads the game
- `game.js`: Main entry point that initializes the Phaser game
- `style.css`: Styles for the game container
- `src/scenes/`: Contains game scenes (BootScene.js, GameScene.js)
- `src/utils/`: Contains utility modules for storage, skins, sound, and ads
- `assets/`: Directory for assets (currently empty as the game uses procedural graphics)
- `README.md`: Detailed documentation on how to play, run, and build the game
- `LICENSE`: MIT License file

## Key Components

### Game Scenes

1. **BootScene (`src/scenes/BootScene.js`)**:
   - Initial scene that loads assets (currently no assets to load)
   - Transitions to GameScene after preload

2. **GameScene (`src/scenes/GameScene.js`)**:
   - Main gameplay scene
   - Handles player input, obstacle spawning, collision detection, scoring, and game over logic
   - Manages difficulty progression (obstacles move faster as score increases)
   - Integrates with SkinManager for character skins
   - Uses SoundManager for audio effects

### Utility Modules

1. **Storage (`src/utils/storage.js`)**:
   - Handles localStorage operations for high scores and unlocked skins

2. **Skins (`src/utils/skins.js`)**:
   - Manages character skins (circle, square, triangle, diamond)
   - Handles skin unlocking based on score thresholds
   - Provides drawing functions for different skin types

3. **Sound (`src/utils/sound.js`)**:
   - Implements sound effects using Web Audio API
   - Provides functions for tap, score, and game over sounds

4. **Ads (`src/utils/ads.js`)**:
   - Contains stubs for ad integration
   - Includes functions for rewarded ads and interstitial ads
   - Provides guidance on how to integrate with different platform SDKs

## Building and Running

### How to Run
1. Clone or download this repository
2. Open `index.html` in a web browser
3. Start playing!

### How to Build for Platforms

#### Facebook Instant Games
1. Package all files into a ZIP archive
2. Upload to Facebook Instant Games dashboard
3. Configure the game settings as needed

#### Android
1. Use Cordova or Capacitor to wrap the game in a native Android app
2. Integrate AdMob SDK for ads
3. Build and publish to Google Play Store

## Development Conventions

- The game uses ES6 modules for organization
- Procedural graphics are used instead of image assets
- The code follows a component-based structure with clear separation of concerns
- Utility modules are implemented as singleton classes
- The game is designed to be responsive and work on both mobile and desktop
- Ad integration is implemented through stub functions that can be easily replaced with real SDK calls

## License

This project is licensed under the MIT License.