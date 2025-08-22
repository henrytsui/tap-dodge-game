/**
 * Free Sprite Asset Configurations
 * Curated collection of free sprite assets for character skins
 * Sources: Kenney.nl, OpenGameArt.org, and other CC0/CC BY licensed assets
 */

import SpriteAssetConfig from './SpriteAssetConfig.js';

/**
 * Configuration for Kenney.nl Roguelike Characters
 * License: CC0 (Public Domain)
 * Source: https://kenney.nl/assets/roguelike-characters
 */
const KENNEY_ROGUELIKE_CONFIG = new SpriteAssetConfig({
    key: "kenney-roguelike",
    source: "external",
    assetUrl: "https://kenney.nl/content/3-assets/45-roguelike-characters/roguelike-characters.png",
    license: "CC0",
    attribution: "Kenney.nl",
    frameWidth: 16,
    frameHeight: 16,
    frameCount: 57,
    framesPerRow: 19,
    spacing: 0,
    margin: 0,
    characterMappings: [
        { frame: 0, skinId: "knight", name: "Knight", type: "warrior", unlockRequirement: { type: 'score', value: 20 }, description: "Brave knight ready for battle" },
        { frame: 1, skinId: "wizard", name: "Wizard", type: "mage", unlockRequirement: { type: 'score', value: 35 }, description: "Powerful wizard with ancient magic" },
        { frame: 2, skinId: "archer", name: "Archer", type: "ranger", unlockRequirement: { type: 'score', value: 50 }, description: "Swift archer with deadly aim" },
        { frame: 3, skinId: "rogue", name: "Rogue", type: "stealth", unlockRequirement: { type: 'score', value: 75 }, description: "Stealthy rogue moving in shadows" },
        { frame: 19, skinId: "orc", name: "Orc", type: "beast", unlockRequirement: { type: 'score', value: 100 }, description: "Fierce orc warrior" },
        { frame: 20, skinId: "skeleton", name: "Skeleton", type: "undead", unlockRequirement: { type: 'score', value: 125 }, description: "Animated skeleton fighter" },
        { frame: 38, skinId: "demon", name: "Demon", type: "dark", unlockRequirement: { type: 'score', value: 200 }, description: "Demonic entity from the abyss" }
    ],
    fallback: "procedural",
    validation: {
        minSize: { width: 16, height: 16 },
        maxSize: { width: 64, height: 64 },
        requiredFrames: 7,
        allowedFormats: ['png']
    }
});

/**
 * Configuration for Kenney.nl Pixel Platformer Characters
 * License: CC0 (Public Domain)
 * Source: https://kenney.nl/assets/pixel-platformer
 */
const KENNEY_PLATFORMER_CONFIG = new SpriteAssetConfig({
    key: "kenney-platformer",
    source: "external",
    assetUrl: "https://kenney.nl/content/3-assets/9-pixel-platformer/characters.png",
    license: "CC0",
    attribution: "Kenney.nl",
    frameWidth: 24,
    frameHeight: 24,
    frameCount: 8,
    framesPerRow: 4,
    spacing: 0,
    margin: 0,
    characterMappings: [
        { frame: 0, skinId: "pink_alien", name: "Pink Alien", type: "alien", unlockRequirement: { type: 'score', value: 15 }, description: "Friendly pink alien explorer" },
        { frame: 1, skinId: "blue_alien", name: "Blue Alien", type: "alien", unlockRequirement: { type: 'score', value: 30 }, description: "Mysterious blue alien" },
        { frame: 2, skinId: "green_alien", name: "Green Alien", type: "alien", unlockRequirement: { type: 'score', value: 45 }, description: "Classic green alien visitor" },
        { frame: 4, skinId: "robot", name: "Robot", type: "mechanical", unlockRequirement: { type: 'score', value: 80 }, description: "Advanced robotic character" }
    ],
    fallback: "procedural"
});

/**
 * Configuration for simple geometric characters (local fallback)
 * These are procedurally generated but styled to match sprite aesthetics
 */
const GEOMETRIC_SPRITES_CONFIG = new SpriteAssetConfig({
    key: "geometric-sprites",
    source: "procedural",
    frameWidth: 32,
    frameHeight: 32,
    frameCount: 6,
    framesPerRow: 6,
    characterMappings: [
        { frame: 0, skinId: "circle_enhanced", name: "Enhanced Circle", type: "geometric", unlockRequirement: { type: 'score', value: 0 }, description: "Classic circle with sprite-style rendering" },
        { frame: 1, skinId: "square_enhanced", name: "Enhanced Square", type: "geometric", unlockRequirement: { type: 'score', value: 10 }, description: "Square with enhanced visual effects" },
        { frame: 2, skinId: "triangle_enhanced", name: "Enhanced Triangle", type: "geometric", unlockRequirement: { type: 'score', value: 25 }, description: "Triangle with sprite-style shading" },
        { frame: 3, skinId: "diamond_enhanced", name: "Enhanced Diamond", type: "geometric", unlockRequirement: { type: 'score', value: 40 }, description: "Diamond with crystalline effects" },
        { frame: 4, skinId: "star", name: "Star", type: "geometric", unlockRequirement: { type: 'score', value: 60 }, description: "Five-pointed star character" },
        { frame: 5, skinId: "hexagon", name: "Hexagon", type: "geometric", unlockRequirement: { type: 'score', value: 90 }, description: "Six-sided geometric character" }
    ],
    fallback: "procedural"
});

/**
 * Configuration for retro-style characters
 * Using pixel art style with 8-bit aesthetic
 */
const RETRO_CHARACTERS_CONFIG = new SpriteAssetConfig({
    key: "retro-characters",
    source: "hybrid", // Mix of external and procedural
    frameWidth: 16,
    frameHeight: 16,
    frameCount: 8,
    framesPerRow: 4,
    characterMappings: [
        { frame: 0, skinId: "pacman", name: "Pac-Style", type: "retro", unlockRequirement: { type: 'score', value: 120 }, description: "Classic arcade-style character" },
        { frame: 1, skinId: "invader", name: "Space Invader", type: "retro", unlockRequirement: { type: 'score', value: 150 }, description: "Iconic space invader design" },
        { frame: 2, skinId: "mushroom", name: "Power Mushroom", type: "retro", unlockRequirement: { type: 'score', value: 180 }, description: "Power-up inspired character" },
        { frame: 3, skinId: "coin", name: "Golden Coin", type: "retro", unlockRequirement: { type: 'score', value: 250 }, description: "Collectible coin character" }
    ],
    fallback: "procedural"
});

/**
 * Configuration for animal characters
 * Using simple but recognizable animal sprites
 */
const ANIMAL_CHARACTERS_CONFIG = new SpriteAssetConfig({
    key: "animal-characters",
    source: "procedural", // Generated with animal-like characteristics
    frameWidth: 24,
    frameHeight: 24,
    frameCount: 6,
    framesPerRow: 3,
    characterMappings: [
        { frame: 0, skinId: "cat", name: "Cat", type: "animal", unlockRequirement: { type: 'score', value: 65 }, description: "Agile cat character" },
        { frame: 1, skinId: "dog", name: "Dog", type: "animal", unlockRequirement: { type: 'score', value: 85 }, description: "Loyal dog companion" },
        { frame: 2, skinId: "bird", name: "Bird", type: "animal", unlockRequirement: { type: 'score', value: 110 }, description: "Flying bird character" },
        { frame: 3, skinId: "fish", name: "Fish", type: "animal", unlockRequirement: { type: 'score', value: 140 }, description: "Swimming fish character" },
        { frame: 4, skinId: "butterfly", name: "Butterfly", type: "animal", unlockRequirement: { type: 'score', value: 170 }, description: "Graceful butterfly" },
        { frame: 5, skinId: "bee", name: "Bee", type: "animal", unlockRequirement: { type: 'score', value: 220 }, description: "Busy bee character" }
    ],
    fallback: "procedural"
});

/**
 * Master configuration object containing all sprite asset configurations
 */
const SPRITE_CONFIGURATIONS = {
    // Primary external assets (highest priority)
    primary: [
        KENNEY_ROGUELIKE_CONFIG,
        KENNEY_PLATFORMER_CONFIG
    ],
    
    // Secondary procedural assets (medium priority)
    secondary: [
        GEOMETRIC_SPRITES_CONFIG,
        RETRO_CHARACTERS_CONFIG,
        ANIMAL_CHARACTERS_CONFIG
    ],
    
    // Emergency fallback (always available)
    fallback: GEOMETRIC_SPRITES_CONFIG
};

/**
 * Asset loading priority order
 */
const LOADING_PRIORITY = [
    'kenney-roguelike',
    'kenney-platformer',
    'geometric-sprites',
    'retro-characters',
    'animal-characters'
];

/**
 * Asset metadata for attribution and licensing
 */
const ASSET_METADATA = {
    'kenney-roguelike': {
        author: 'Kenney',
        website: 'https://kenney.nl',
        license: 'CC0',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        description: 'Roguelike character sprites from Kenney.nl asset pack'
    },
    'kenney-platformer': {
        author: 'Kenney',
        website: 'https://kenney.nl',
        license: 'CC0',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        description: 'Platformer character sprites from Kenney.nl asset pack'
    },
    'geometric-sprites': {
        author: 'Tap & Dodge Game',
        license: 'MIT',
        description: 'Procedurally generated geometric characters'
    },
    'retro-characters': {
        author: 'Tap & Dodge Game',
        license: 'MIT',
        description: 'Retro-style procedurally generated characters'
    },
    'animal-characters': {
        author: 'Tap & Dodge Game',
        license: 'MIT',
        description: 'Animal-themed procedurally generated characters'
    }
};

/**
 * Validation rules for all sprite assets
 */
const GLOBAL_VALIDATION_RULES = {
    maxTotalAssets: 5,
    maxCharactersPerAsset: 10,
    minCharacterSize: { width: 16, height: 16 },
    maxCharacterSize: { width: 64, height: 64 },
    allowedFormats: ['png', 'jpg', 'webp'],
    maxFileSize: 2 * 1024 * 1024, // 2MB per asset
    requiredProperties: ['skinId', 'name', 'type', 'unlockRequirement']
};

/**
 * Performance settings for sprite loading
 */
const PERFORMANCE_SETTINGS = {
    maxConcurrentLoads: 2,
    loadTimeout: 15000, // 15 seconds
    retryAttempts: 2,
    retryDelay: 1000, // 1 second
    enablePreloading: true,
    preloadOnIdle: true,
    compressionEnabled: true,
    cacheExpiry: 7 * 24 * 60 * 60 * 1000 // 7 days
};

/**
 * Get configuration by key
 * @param {string} key - Configuration key
 * @returns {SpriteAssetConfig|null} Configuration or null if not found
 */
function getConfigByKey(key) {
    const allConfigs = [...SPRITE_CONFIGURATIONS.primary, ...SPRITE_CONFIGURATIONS.secondary];
    return allConfigs.find(config => config.key === key) || null;
}

/**
 * Get all character mappings from all configurations
 * @returns {Array} Array of all character mappings with source info
 */
function getAllCharacterMappings() {
    const allConfigs = [...SPRITE_CONFIGURATIONS.primary, ...SPRITE_CONFIGURATIONS.secondary];
    const mappings = [];
    
    allConfigs.forEach(config => {
        config.characterMappings.forEach(mapping => {
            mappings.push({
                ...mapping,
                sourceConfig: config.key,
                source: config.source,
                priority: LOADING_PRIORITY.indexOf(config.key) + 1
            });
        });
    });
    
    return mappings.sort((a, b) => a.priority - b.priority);
}

/**
 * Get configurations by source type
 * @param {string} sourceType - Source type ('external', 'procedural', 'hybrid')
 * @returns {Array} Array of matching configurations
 */
function getConfigsBySource(sourceType) {
    const allConfigs = [...SPRITE_CONFIGURATIONS.primary, ...SPRITE_CONFIGURATIONS.secondary];
    return allConfigs.filter(config => config.source === sourceType);
}

/**
 * Validate all configurations
 * @returns {Object} Validation results
 */
function validateAllConfigurations() {
    const results = {
        valid: true,
        errors: [],
        warnings: [],
        configResults: {}
    };
    
    const allConfigs = [...SPRITE_CONFIGURATIONS.primary, ...SPRITE_CONFIGURATIONS.secondary];
    
    allConfigs.forEach(config => {
        const validation = config.validate();
        results.configResults[config.key] = validation;
        
        if (!validation.valid) {
            results.valid = false;
            results.errors.push(`Config ${config.key}: ${validation.errors.join(', ')}`);
        }
    });
    
    // Check for duplicate skin IDs across configurations
    const allMappings = getAllCharacterMappings();
    const skinIds = allMappings.map(m => m.skinId);
    const duplicates = skinIds.filter((id, index) => skinIds.indexOf(id) !== index);
    
    if (duplicates.length > 0) {
        results.warnings.push(`Duplicate skin IDs found: ${[...new Set(duplicates)].join(', ')}`);
    }
    
    return results;
}

// Export everything for use in other modules
export {
    SPRITE_CONFIGURATIONS,
    LOADING_PRIORITY,
    ASSET_METADATA,
    GLOBAL_VALIDATION_RULES,
    PERFORMANCE_SETTINGS,
    getConfigByKey,
    getAllCharacterMappings,
    getConfigsBySource,
    validateAllConfigurations,
    
    // Individual configurations for direct access
    KENNEY_ROGUELIKE_CONFIG,
    KENNEY_PLATFORMER_CONFIG,
    GEOMETRIC_SPRITES_CONFIG,
    RETRO_CHARACTERS_CONFIG,
    ANIMAL_CHARACTERS_CONFIG
};

export default SPRITE_CONFIGURATIONS;