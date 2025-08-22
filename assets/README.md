# Assets Directory

This directory contains all game assets including spritesheets, configurations, and asset definitions for the Tap & Dodge game's enhanced character system.

## Directory Structure

```
assets/
├── spritesheets/          # Image files for character spritesheets
├── definitions/           # JSON configuration files
│   └── skin-config.json  # Skin and spritesheet definitions
└── README.md             # This file
```

## Spritesheets Directory

The `spritesheets/` directory contains external image files that can be loaded by the SpritesheetLoader. Currently, the game uses procedural generation as the primary method, with file-based loading as an optional enhancement.

### Supported Formats
- PNG (recommended)
- JPG
- WebP (for modern browsers)

### Naming Convention
- `characters.png` - Default character spritesheet
- `premium-characters.png` - Premium character designs
- `animated-characters.png` - Multi-frame animated characters

### Spritesheet Layout
Spritesheets should follow a grid layout:
- **Frame Size**: 64x64 pixels (recommended)
- **Layout**: Horizontal strips or grid layouts
- **Spacing**: Optional spacing between frames
- **Margin**: Optional margin around the entire spritesheet

## Configuration Files

### skin-config.json

This file defines all available skins, their properties, animations, and visual effects. It includes:

#### Spritesheet Definitions
```json
{
  "spritesheets": {
    "spritesheet-key": {
      "key": "unique-identifier",
      "source": "file|procedural",
      "path": "assets/path/to/image.png",
      "frameWidth": 64,
      "frameHeight": 64,
      "frameCount": 5,
      "framesPerRow": 5,
      "spacing": 0,
      "margin": 0,
      "fallback": "procedural"
    }
  }
}
```

#### Skin Definitions
```json
{
  "skins": [
    {
      "id": "unique-skin-id",
      "name": "Display Name",
      "unlocked": false,
      "spritesheet": "spritesheet-key",
      "frame": 0,
      "animationFrames": [0, 1, 2],
      "unlockRequirement": {
        "type": "score|achievement",
        "value": 100
      },
      "visual": {
        "primaryColor": "#ffffff",
        "secondaryColor": "#cccccc",
        "glowEffect": true,
        "trailEffect": true,
        "specialEffect": "color-shift"
      },
      "animations": {
        "idle": {
          "scaleAmount": 0.05,
          "duration": 2000,
          "floatAmount": 5
        },
        "movement": {
          "scaleAmount": 0.2,
          "rotationAmount": 0.1
        },
        "impact": {
          "flashColor": "0xffffff",
          "scaleAmount": 0.3
        },
        "unlock": {
          "glowColor": "0xffffff",
          "particleCount": 20,
          "rotationAmount": 6.28
        }
      },
      "description": "Character description"
    }
  ]
}
```

## Loading Priority

The SpritesheetLoader follows this loading priority:

1. **External Files**: Attempts to load from `spritesheets/` directory
2. **Procedural Generation**: Falls back to procedural generation
3. **Error Handling**: Provides basic fallback shapes if all else fails

## Adding New Characters

To add new character skins:

1. **Create the image** (optional):
   - Design a 64x64 pixel character frame
   - Add to appropriate spritesheet image
   - Place in `spritesheets/` directory

2. **Update configuration**:
   - Add spritesheet definition (if new file)
   - Add skin definition with proper frame index
   - Configure animations and visual effects
   - Set unlock requirements

3. **Test**:
   - Verify loading in development
   - Test animations and effects
   - Confirm unlock mechanics work

## Animation Configuration

### Idle Animations
- `scaleAmount`: How much the character scales during breathing effect
- `duration`: Duration of one complete idle cycle
- `floatAmount`: Vertical floating distance

### Movement Animations
- `scaleAmount`: Scale increase on movement
- `rotationAmount`: Rotation angle during movement

### Impact Animations
- `flashColor`: Color of flash effect on near miss
- `scaleAmount`: Scale increase during impact

### Unlock Animations
- `glowColor`: Color of celebration glow
- `particleCount`: Number of particles in burst
- `rotationAmount`: Total rotation during celebration

## Visual Effects

### Available Effects
- `glowEffect`: Persistent glow around character
- `trailEffect`: Enhanced particle trails
- `specialEffect`: Custom effects like "color-shift"

### Color Format
Colors can be specified as:
- Hex strings: `"#ffffff"`
- Hex numbers: `"0xffffff"`
- Color names: `"white"` (limited support)

## Performance Considerations

- Keep spritesheets under 2048x2048 pixels
- Use power-of-2 dimensions when possible
- Optimize images for web (compressed PNG)
- Limit the number of simultaneous visual effects
- Test on mobile devices for performance

## Development Tools

The game includes several utilities for working with the spritesheet system:

- **SpritesheetLoader**: Handles loading and fallback
- **AnimationController**: Manages character animations
- **SkinManager**: Tracks unlocks and current selection

## Troubleshooting

### Common Issues

1. **Spritesheet not loading**:
   - Check file path in configuration
   - Verify image format is supported
   - Check browser console for errors

2. **Animation not playing**:
   - Verify animation configuration syntax
   - Check that skin is properly unlocked
   - Ensure AnimationController is initialized

3. **Visual effects not showing**:
   - Check visual effect flags in skin definition
   - Verify color format is correct
   - Test with simpler effects first

### Debug Mode

Enable debug logging by opening browser console and checking for:
- Spritesheet loading messages
- Animation controller status
- Skin manager state updates