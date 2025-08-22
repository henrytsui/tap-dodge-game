// Enhanced skin system for the player character
import StorageUtil from './storage.js';

class SkinManager {
    constructor() {
        // Enhanced skin definitions with metadata and animation configs
        this.skins = this.initializeDefaultSkins();
        this.currentSkin = 'circle';
        this.spritesheets = new Map();
        this.loadUnlockedSkins();
        this.initializeSpritesheetMappings();
    }

    /**
     * Initialize default skin definitions with enhanced metadata
     * @returns {Array} Array of skin definitions
     */
    initializeDefaultSkins() {
        return [
            {
                id: 'circle',
                name: 'Circle',
                unlocked: true,
                spritesheet: 'characters',
                frame: 0,
                animationFrames: [0],
                unlockRequirement: { type: 'default', value: 0 },
                visual: {
                    primaryColor: '#ffffff',
                    secondaryColor: '#cccccc',
                    glowEffect: false,
                    trailEffect: false
                },
                animations: {
                    idle: { scaleAmount: 0.03, duration: 2500 },
                    movement: { scaleAmount: 0.15, rotationAmount: 0.05 },
                    impact: { flashColor: 0xffffff, scaleAmount: 0.2 },
                    unlock: { glowColor: 0xffffff, particleCount: 15 }
                },
                description: 'Classic circular character - simple and reliable'
            },
            {
                id: 'square',
                name: 'Square',
                unlocked: false,
                spritesheet: 'characters',
                frame: 1,
                animationFrames: [1],
                unlockRequirement: { type: 'score', value: 10 },
                visual: {
                    primaryColor: '#00ff00',
                    secondaryColor: '#00aa00',
                    glowEffect: false,
                    trailEffect: false
                },
                animations: {
                    idle: { scaleAmount: 0.02, duration: 2000 },
                    movement: { scaleAmount: 0.25, rotationAmount: 0.1 },
                    impact: { flashColor: 0x00ff00, scaleAmount: 0.3 },
                    unlock: { glowColor: 0x00ff00, particleCount: 20 }
                },
                description: 'Sturdy square shape - built for stability'
            },
            {
                id: 'triangle',
                name: 'Triangle',
                unlocked: false,
                spritesheet: 'characters',
                frame: 2,
                animationFrames: [2],
                unlockRequirement: { type: 'score', value: 25 },
                visual: {
                    primaryColor: '#0080ff',
                    secondaryColor: '#0040aa',
                    glowEffect: false,
                    trailEffect: true
                },
                animations: {
                    idle: { scaleAmount: 0.04, duration: 1800, floatAmount: 8 },
                    movement: { scaleAmount: 0.2, rotationAmount: 0.15 },
                    impact: { flashColor: 0x0080ff, scaleAmount: 0.35 },
                    unlock: { glowColor: 0x0080ff, particleCount: 25 }
                },
                description: 'Sharp triangle design - cuts through challenges'
            },
            {
                id: 'diamond',
                name: 'Diamond',
                unlocked: false,
                spritesheet: 'characters',
                frame: 3,
                animationFrames: [3],
                unlockRequirement: { type: 'score', value: 50 },
                visual: {
                    primaryColor: '#ff80ff',
                    secondaryColor: '#aa00aa',
                    glowEffect: true,
                    trailEffect: true
                },
                animations: {
                    idle: { scaleAmount: 0.06, duration: 1500, floatAmount: 10 },
                    movement: { scaleAmount: 0.3, rotationAmount: 0.2 },
                    impact: { flashColor: 0xff80ff, scaleAmount: 0.4 },
                    unlock: { glowColor: 0xff80ff, particleCount: 30 }
                },
                description: 'Precious diamond form - rare and brilliant'
            },
            {
                id: 'chameleon',
                name: 'Chameleon',
                unlocked: false,
                spritesheet: 'characters',
                frame: 4,
                animationFrames: [4],
                unlockRequirement: { type: 'score', value: 100 },
                visual: {
                    primaryColor: '#00ff00',
                    secondaryColor: '#008800',
                    glowEffect: true,
                    trailEffect: true,
                    specialEffect: 'color-shift'
                },
                animations: {
                    idle: { scaleAmount: 0.05, duration: 2200, floatAmount: 6 },
                    movement: { scaleAmount: 0.25, rotationAmount: 0.12 },
                    impact: { flashColor: 0x00ff00, scaleAmount: 0.45 },
                    unlock: { glowColor: 0x00ff00, particleCount: 40, rotationAmount: Math.PI * 3 }
                },
                description: 'Master chameleon - adapts to any situation'
            }
        ];
    }

    /**
     * Initialize spritesheet mappings
     */
    initializeSpritesheetMappings() {
        this.spritesheets.set('characters', {
            key: 'characters',
            frameWidth: 40,
            frameHeight: 40,
            frameCount: 5
        });
    }
    
    /**
     * Load unlocked skins from storage
     */
    loadUnlockedSkins() {
        const unlockedSkins = StorageUtil.getUnlockedSkins();
        this.skins = this.skins.map(skin => ({
            ...skin,
            unlocked: unlockedSkins.includes(skin.id)
        }));
    }
    
    /**
     * Unlock a skin and save to storage
     * @param {string} skinId - ID of the skin to unlock
     * @returns {boolean} True if skin was unlocked, false if already unlocked or not found
     */
    unlockSkin(skinId) {
        const skin = this.skins.find(s => s.id === skinId);
        if (skin && !skin.unlocked) {
            skin.unlocked = true;
            this.saveUnlockedSkins();
            return true;
        }
        return false;
    }
    
    /**
     * Save unlocked skins to storage
     */
    saveUnlockedSkins() {
        const unlockedSkins = this.skins
            .filter(skin => skin.unlocked)
            .map(skin => skin.id);
        StorageUtil.setUnlockedSkins(unlockedSkins);
    }
    
    /**
     * Set the current active skin
     * @param {string} skinId - ID of the skin to set as current
     * @returns {boolean} True if skin was set, false if not unlocked or not found
     */
    setCurrentSkin(skinId) {
        const skin = this.skins.find(s => s.id === skinId);
        if (skin && skin.unlocked) {
            this.currentSkin = skinId;
            return true;
        }
        return false;
    }
    
    /**
     * Get the current active skin definition
     * @returns {Object|null} Current skin definition or null if not found
     */
    getCurrentSkin() {
        return this.skins.find(skin => skin.id === this.currentSkin) || null;
    }
    
    /**
     * Get all skin definitions
     * @returns {Array} Array of skin definitions
     */
    getSkins() {
        return this.skins;
    }
    
    /**
     * Get unlocked skins only
     * @returns {Array} Array of unlocked skin definitions
     */
    getUnlockedSkins() {
        return this.skins.filter(skin => skin.unlocked);
    }
    
    /**
     * Get locked skins only
     * @returns {Array} Array of locked skin definitions
     */
    getLockedSkins() {
        return this.skins.filter(skin => !skin.unlocked);
    }
    
    /**
     * Get the frame index for the current skin
     * @returns {number} Frame index (0-based)
     */
    getCurrentSkinFrame() {
        const skin = this.getCurrentSkin();
        return skin ? skin.frame : 0;
    }

    /**
     * Get animation configuration for current skin
     * @param {string} animationType - Type of animation (idle, movement, impact, unlock)
     * @returns {Object|null} Animation configuration or null
     */
    getCurrentSkinAnimation(animationType) {
        const skin = this.getCurrentSkin();
        return skin?.animations?.[animationType] || null;
    }

    /**
     * Get visual effects configuration for current skin
     * @returns {Object|null} Visual effects configuration or null
     */
    getCurrentSkinVisual() {
        const skin = this.getCurrentSkin();
        return skin?.visual || null;
    }

    /**
     * Check if skin can be unlocked based on score
     * @param {string} skinId - ID of the skin to check
     * @param {number} currentScore - Current player score
     * @returns {boolean} True if skin can be unlocked
     */
    canUnlockSkin(skinId, currentScore) {
        const skin = this.skins.find(s => s.id === skinId);
        if (!skin || skin.unlocked) return false;
        
        const requirement = skin.unlockRequirement;
        if (requirement.type === 'score') {
            return currentScore >= requirement.value;
        }
        
        return false;
    }

    /**
     * Get next skin that can be unlocked
     * @param {number} currentScore - Current player score
     * @returns {Object|null} Next unlockable skin or null
     */
    getNextUnlockableSkin(currentScore) {
        const lockedSkins = this.getLockedSkins()
            .filter(skin => skin.unlockRequirement.type === 'score')
            .sort((a, b) => a.unlockRequirement.value - b.unlockRequirement.value);
        
        return lockedSkins.find(skin => currentScore >= skin.unlockRequirement.value) || null;
    }

    /**
     * Get skin by ID
     * @param {string} skinId - ID of the skin
     * @returns {Object|null} Skin definition or null if not found
     */
    getSkinById(skinId) {
        return this.skins.find(skin => skin.id === skinId) || null;
    }

    /**
     * Register a new spritesheet for skins
     * @param {string} key - Spritesheet key
     * @param {Object} config - Spritesheet configuration
     */
    registerSpritesheet(key, config) {
        this.spritesheets.set(key, config);
    }

    /**
     * Get spritesheet configuration
     * @param {string} key - Spritesheet key
     * @returns {Object|null} Spritesheet configuration or null
     */
    getSpritesheetConfig(key) {
        return this.spritesheets.get(key) || null;
    }

    /**
     * Register a custom skin
     * @param {Object} skinDefinition - Complete skin definition
     * @returns {boolean} True if registered successfully
     */
    registerCustomSkin(skinDefinition) {
        if (!skinDefinition.id || this.skins.find(s => s.id === skinDefinition.id)) {
            console.warn('Skin registration failed: Invalid or duplicate ID');
            return false;
        }

        // Validate required properties
        const requiredProps = ['name', 'spritesheet', 'frame'];
        for (const prop of requiredProps) {
            if (!(prop in skinDefinition)) {
                console.warn(`Skin registration failed: Missing required property '${prop}'`);
                return false;
            }
        }

        // Set defaults for optional properties
        const defaultSkin = {
            unlocked: false,
            animationFrames: [skinDefinition.frame],
            unlockRequirement: { type: 'score', value: 0 },
            visual: {
                primaryColor: '#ffffff',
                secondaryColor: '#cccccc',
                glowEffect: false,
                trailEffect: false
            },
            animations: {
                idle: { scaleAmount: 0.03, duration: 2000 },
                movement: { scaleAmount: 0.2, rotationAmount: 0.1 },
                impact: { flashColor: 0xffffff, scaleAmount: 0.25 },
                unlock: { glowColor: 0xffffff, particleCount: 20 }
            },
            description: 'Custom character skin'
        };

        const completeSkin = { ...defaultSkin, ...skinDefinition };
        this.skins.push(completeSkin);
        return true;
    }

    /**
     * Update skin unlock requirements based on score
     * @param {number} currentScore - Current player score
     * @returns {Array} Array of newly unlocked skin IDs
     */
    updateUnlocks(currentScore) {
        const newlyUnlocked = [];
        
        this.skins.forEach(skin => {
            if (!skin.unlocked && this.canUnlockSkin(skin.id, currentScore)) {
                if (this.unlockSkin(skin.id)) {
                    newlyUnlocked.push(skin.id);
                }
            }
        });
        
        return newlyUnlocked;
    }

    /**
     * Get skin statistics
     * @returns {Object} Statistics about skins
     */
    getStatistics() {
        const total = this.skins.length;
        const unlocked = this.getUnlockedSkins().length;
        const locked = this.getLockedSkins().length;
        
        return {
            total,
            unlocked,
            locked,
            unlockedPercentage: Math.round((unlocked / total) * 100),
            currentSkin: this.currentSkin
        };
    }
}

// Create a singleton instance
const skinManager = new SkinManager();
export default skinManager;
