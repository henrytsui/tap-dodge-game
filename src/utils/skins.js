// Enhanced skin system for the player character
import StorageUtil from './storage.js';
import SpritesheetLoader from './SpritesheetLoader.js';
import { getAllCharacterMappings, SPRITE_CONFIGURATIONS } from './FreeSpriteConfigs.js';

class SkinManager {
    constructor() {
        // Enhanced skin definitions with metadata and animation configs
        this.skins = this.initializeDefaultSkins();
        this.currentSkin = 'circle';
        this.spritesheets = new Map();
        this.spriteSkins = new Map(); // New: Store sprite-based skins
        this.spriteAssets = new Map(); // New: Store loaded sprite assets
        this.isInitialized = false;
        this.spriteLoader = null;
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
     * Initialize sprite-based character system
     * @param {Object} options - Initialization options
     * @returns {Promise<Object>} Initialization results
     */
    async initializeSpriteSystem(options = {}) {
        if (this.isInitialized) {
            return { success: true, message: 'Already initialized' };
        }
        
        try {
            // Initialize sprite loader
            this.spriteLoader = new SpritesheetLoader({
                onProgress: options.onProgress,
                onAssetLoaded: (data) => this.onSpriteAssetLoaded(data),
                onError: options.onError
            });
            
            // Load high-priority sprite assets
            const loadResults = await this.spriteLoader.preloadHighPriorityAssets();
            
            // Process loaded sprites and create skin definitions
            await this.processSpriteAssets(loadResults);
            
            this.isInitialized = true;
            
            return {
                success: true,
                loadResults,
                totalSpriteSkins: this.spriteSkins.size,
                message: 'Sprite system initialized successfully'
            };
        } catch (error) {
            console.error('Failed to initialize sprite system:', error);
            return {
                success: false,
                error: error.message,
                message: 'Sprite system initialization failed, using fallback'
            };
        }
    }
    
    /**
     * Process loaded sprite assets and create skin definitions
     * @param {Object} loadResults - Results from sprite loading
     */
    async processSpriteAssets(loadResults) {
        const allSuccessful = [...loadResults.success, ...loadResults.fallbacks];
        
        for (const result of allSuccessful) {
            await this.processSingleAsset(result.config, result.data);
        }
        
        // Sort sprite skins by unlock requirement
        this.sortSpriteSkinsBy('unlockRequirement');
    }
    
    /**
     * Process a single sprite asset
     * @param {string} configKey - Configuration key
     * @param {Object} assetData - Asset data
     */
    async processSingleAsset(configKey, assetData) {
        const config = this.spriteLoader.getLoadedSpritesheet(configKey)?.config;
        if (!config) return;
        
        // Store asset data
        this.spriteAssets.set(configKey, assetData);
        
        // Create skin definitions for each character mapping
        config.characterMappings.forEach((mapping, index) => {
            const spriteSkin = this.createSpriteSkinDefinition(
                mapping,
                configKey,
                assetData,
                index
            );
            
            this.spriteSkins.set(mapping.skinId, spriteSkin);
            
            // Add to main skins array if not already present
            if (!this.skins.find(skin => skin.id === mapping.skinId)) {
                this.skins.push(spriteSkin);
            }
        });
    }
    
    /**
     * Create sprite skin definition from mapping
     * @param {Object} mapping - Character mapping
     * @param {string} configKey - Configuration key
     * @param {Object} assetData - Asset data
     * @param {number} frameIndex - Frame index
     * @returns {Object} Sprite skin definition
     */
    createSpriteSkinDefinition(mapping, configKey, assetData, frameIndex) {
        return {
            id: mapping.skinId,
            name: mapping.name,
            unlocked: false, // Will be updated based on storage
            spritesheet: configKey,
            frame: mapping.frame,
            animationFrames: [mapping.frame],
            unlockRequirement: mapping.unlockRequirement,
            source: 'sprite', // Mark as sprite-based
            spriteData: {
                configKey,
                frameIndex,
                assetData: assetData.frames[frameIndex],
                atlasData: assetData.atlas
            },
            visual: {
                primaryColor: this.getColorFromSprite(assetData.frames[frameIndex]),
                secondaryColor: this.getDominantColors(assetData.frames[frameIndex])[1] || '#cccccc',
                glowEffect: mapping.type === 'magical' || mapping.type === 'dark',
                trailEffect: mapping.type === 'fast' || mapping.type === 'ethereal',
                spriteEffects: true
            },
            animations: {
                idle: { 
                    scaleAmount: 0.03, 
                    duration: 2000 + (frameIndex * 200),
                    spriteAnimation: true
                },
                movement: { 
                    scaleAmount: 0.15, 
                    rotationAmount: 0.05,
                    spriteAnimation: true
                },
                impact: { 
                    flashColor: 0xffffff, 
                    scaleAmount: 0.25,
                    spriteAnimation: true
                },
                unlock: { 
                    glowColor: 0xffffff, 
                    particleCount: 20,
                    spriteAnimation: true
                }
            },
            description: mapping.description || `${mapping.name} character from ${configKey}`,
            type: mapping.type || 'sprite',
            metadata: {
                sourceAsset: configKey,
                originalFrame: mapping.frame,
                createdAt: Date.now(),
                version: '1.0'
            }
        };
    }
    
    /**
     * Handle sprite asset loaded event
     * @param {Object} data - Asset data
     */
    onSpriteAssetLoaded(data) {
        console.log(`Sprite asset loaded: ${data.config} (${data.characterCount} characters)`);
        
        // Trigger skin unlock check for newly loaded sprites
        this.checkSpriteUnlocks();
    }
    
    /**
     * Check sprite unlocks based on current progress
     */
    checkSpriteUnlocks() {
        // Get current high score
        const currentScore = StorageUtil.getHighScore() || 0;
        
        // Update unlocks for sprite skins
        let newUnlocks = 0;
        this.spriteSkins.forEach((skin, skinId) => {
            if (!skin.unlocked && this.canUnlockSkin(skinId, currentScore)) {
                if (this.unlockSkin(skinId)) {
                    newUnlocks++;
                }
            }
        });
        
        if (newUnlocks > 0) {
            console.log(`Unlocked ${newUnlocks} new sprite skins`);
        }
    }
    
    /**
     * Get dominant colors from sprite frame
     * @param {Object} frameData - Frame data
     * @returns {Array} Array of dominant colors
     */
    getDominantColors(frameData) {
        // Simplified color extraction - in practice, you'd analyze pixel data
        return ['#ffffff', '#cccccc', '#999999'];
    }
    
    /**
     * Get primary color from sprite
     * @param {Object} frameData - Frame data
     * @returns {string} Primary color
     */
    getColorFromSprite(frameData) {
        // Simplified implementation
        return '#ffffff';
    }
    
    /**
     * Sort sprite skins by a property
     * @param {string} property - Property to sort by
     */
    sortSpriteSkinsBy(property) {
        if (property === 'unlockRequirement') {
            // Convert Map to array, sort, and convert back
            const sortedEntries = Array.from(this.spriteSkins.entries())
                .sort((a, b) => {
                    const aValue = a[1].unlockRequirement?.value || 0;
                    const bValue = b[1].unlockRequirement?.value || 0;
                    return aValue - bValue;
                });
            
            this.spriteSkins = new Map(sortedEntries);
        }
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
        // Check sprite skins first (higher priority)
        const spriteSkin = this.spriteSkins.get(skinId);
        if (spriteSkin) {
            return spriteSkin;
        }
        
        // Fallback to regular skins
        return this.skins.find(skin => skin.id === skinId) || null;
    }
    
    /**
     * Get all sprite-based skins
     * @returns {Array} Array of sprite skin definitions
     */
    getSpriteSkins() {
        return Array.from(this.spriteSkins.values());
    }
    
    /**
     * Get sprite skins by type
     * @param {string} type - Skin type
     * @returns {Array} Array of matching sprite skins
     */
    getSpriteSkinsBy(type) {
        return this.getSpriteSkins().filter(skin => skin.type === type);
    }
    
    /**
     * Check if a skin is sprite-based
     * @param {string} skinId - Skin ID
     * @returns {boolean} True if sprite-based
     */
    isSpriteSkin(skinId) {
        return this.spriteSkins.has(skinId);
    }
    
    /**
     * Get sprite frame data for a skin
     * @param {string} skinId - Skin ID
     * @returns {Object|null} Sprite frame data or null
     */
    getSpriteFrameData(skinId) {
        const spriteSkin = this.spriteSkins.get(skinId);
        return spriteSkin?.spriteData || null;
    }
    
    /**
     * Load additional sprite assets
     * @param {Array} configKeys - Configuration keys to load
     * @returns {Promise<Object>} Loading results
     */
    async loadAdditionalSprites(configKeys) {
        if (!this.spriteLoader) {
            throw new Error('Sprite system not initialized');
        }
        
        const configs = configKeys.map(key => {
            // Get config from available configurations
            const allConfigs = [...SPRITE_CONFIGURATIONS.primary, ...SPRITE_CONFIGURATIONS.secondary];
            return allConfigs.find(config => config.key === key);
        }).filter(Boolean);
        
        const results = await Promise.allSettled(
            configs.map(config => this.spriteLoader.loadSpriteAsset(config))
        );
        
        const loadResults = { success: [], failed: [] };
        
        results.forEach((result, index) => {
            const config = configs[index];
            if (result.status === 'fulfilled') {
                loadResults.success.push({ config: config.key, data: result.value });
                this.processSingleAsset(config.key, result.value);
            } else {
                loadResults.failed.push({ config: config.key, error: result.reason.message });
            }
        });
        
        return loadResults;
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
        
        const spriteSkinsCount = this.spriteSkins.size;
        const spriteUnlocked = this.getSpriteSkins().filter(skin => skin.unlocked).length;
        
        return {
            total,
            unlocked,
            locked,
            unlockedPercentage: Math.round((unlocked / total) * 100),
            currentSkin: this.currentSkin,
            sprites: {
                total: spriteSkinsCount,
                unlocked: spriteUnlocked,
                locked: spriteSkinsCount - spriteUnlocked,
                unlockedPercentage: spriteSkinsCount > 0 ? 
                    Math.round((spriteUnlocked / spriteSkinsCount) * 100) : 0
            },
            spriteSystemInitialized: this.isInitialized,
            loadedAssets: this.spriteAssets.size
        };
    }
    
    /**
     * Get sprite system status
     * @returns {Object} Sprite system status
     */
    getSpriteSystemStatus() {
        return {
            initialized: this.isInitialized,
            loader: this.spriteLoader ? 'Ready' : 'Not initialized',
            loadedAssets: Array.from(this.spriteAssets.keys()),
            spriteSkins: Array.from(this.spriteSkins.keys()),
            statistics: this.spriteLoader?.getLoadingStatistics() || null
        };
    }
    
    /**
     * Refresh sprite system (reload assets)
     * @returns {Promise<Object>} Refresh results
     */
    async refreshSpriteSystem() {
        if (!this.spriteLoader) {
            return await this.initializeSpriteSystem();
        }
        
        // Clear existing sprite data
        this.spriteSkins.clear();
        this.spriteAssets.clear();
        
        // Reload assets
        const loadResults = await this.spriteLoader.loadAllSprites();
        await this.processSpriteAssets(loadResults);
        
        return {
            success: true,
            loadResults,
            message: 'Sprite system refreshed successfully'
        };
    }
}

// Create a singleton instance
const skinManager = new SkinManager();

// Auto-initialize sprite system when DOM is ready
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            skinManager.initializeSpriteSystem().catch(error => {
                console.warn('Failed to auto-initialize sprite system:', error);
            });
        });
    } else {
        // DOM already loaded
        setTimeout(() => {
            skinManager.initializeSpriteSystem().catch(error => {
                console.warn('Failed to auto-initialize sprite system:', error);
            });
        }, 100);
    }
}

export default skinManager;
