/**
 * Configuration class for sprite-based character assets
 * Manages external sprite asset definitions and validation rules
 */
class SpriteAssetConfig {
    constructor(config) {
        this.key = config.key;
        this.source = config.source || 'external'; // 'external', 'procedural', 'hybrid', 'file'
        this.assetUrl = config.assetUrl;
        this.path = config.path; // Local file path for 'file' source type
        this.license = config.license || 'Unknown';
        this.attribution = config.attribution || 'Unknown Author';
        
        // Frame configuration for spritesheet processing
        this.frameConfig = {
            width: config.frameWidth || 32,
            height: config.frameHeight || 32,
            count: config.frameCount || 1,
            perRow: config.framesPerRow || 1,
            spacing: config.spacing || 0,
            margin: config.margin || 0
        };
        
        // Character mappings from frames to skin definitions
        this.characterMappings = config.characterMappings || [];
        
        // Fallback configuration
        this.fallback = config.fallback || 'procedural';
        
        // Validation rules
        this.validation = {
            minSize: config.validation?.minSize || { width: 16, height: 16 },
            maxSize: config.validation?.maxSize || { width: 128, height: 128 },
            requiredFrames: config.validation?.requiredFrames || 1,
            allowedFormats: config.validation?.allowedFormats || ['png', 'jpg', 'webp'],
            maxFileSize: config.validation?.maxFileSize || 1024 * 1024 // 1MB
        };
        
        // Performance settings
        this.performance = {
            enableCache: config.performance?.enableCache !== false,
            cacheExpiry: config.performance?.cacheExpiry || 24 * 60 * 60 * 1000, // 24 hours
            enableCompression: config.performance?.enableCompression !== false,
            targetQuality: config.performance?.targetQuality || 0.8
        };
    }

    /**
     * Validate the configuration
     * @returns {Object} Validation result with status and errors
     */
    validate() {
        const errors = [];

        // Required fields validation
        if (!this.key) {
            errors.push('Configuration key is required');
        }

        if (this.source === 'external' && !this.assetUrl) {
            errors.push('Asset URL is required for external sources');
        }

        if (this.source === 'file' && !this.path) {
            errors.push('Local file path is required for file sources');
        }

        // Frame configuration validation
        if (this.frameConfig.width <= 0 || this.frameConfig.height <= 0) {
            errors.push('Frame dimensions must be positive');
        }

        if (this.frameConfig.count <= 0) {
            errors.push('Frame count must be positive');
        }

        if (this.frameConfig.perRow <= 0) {
            errors.push('Frames per row must be positive');
        }

        // Character mappings validation
        if (this.characterMappings.length > 0) {
            for (const mapping of this.characterMappings) {
                if (!mapping.skinId || !mapping.name || mapping.frame === undefined) {
                    errors.push(`Invalid character mapping: ${JSON.stringify(mapping)}`);
                }
                
                if (mapping.frame >= this.frameConfig.count) {
                    errors.push(`Character mapping frame ${mapping.frame} exceeds frame count ${this.frameConfig.count}`);
                }
            }
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }

    /**
     * Get the resource URL or path for loading the asset
     * @returns {string} URL for external sources, path for file sources
     */
    getResourceLocation() {
        if (this.source === 'file' && this.path) {
            return this.path;
        }
        if (this.source === 'external' && this.assetUrl) {
            return this.assetUrl;
        }
        return null;
    }

    /**
     * Check if this configuration has a valid resource location
     * @returns {boolean} True if resource location is available
     */
    hasValidResourceLocation() {
        return this.getResourceLocation() !== null;
    }

    /**
     * Get character mapping by skin ID
     * @param {string} skinId - The skin ID to find
     * @returns {Object|null} Character mapping or null if not found
     */
    getCharacterMapping(skinId) {
        return this.characterMappings.find(mapping => mapping.skinId === skinId) || null;
    }

    /**
     * Get all character mappings
     * @returns {Array} Array of character mappings
     */
    getAllCharacterMappings() {
        return [...this.characterMappings];
    }

    /**
     * Add a new character mapping
     * @param {Object} mapping - Character mapping to add
     * @returns {boolean} True if added successfully
     */
    addCharacterMapping(mapping) {
        if (!mapping.skinId || !mapping.name || mapping.frame === undefined) {
            return false;
        }

        // Check for duplicate skin ID
        if (this.getCharacterMapping(mapping.skinId)) {
            return false;
        }

        // Validate frame index
        if (mapping.frame >= this.frameConfig.count) {
            return false;
        }

        this.characterMappings.push({
            frame: mapping.frame,
            skinId: mapping.skinId,
            name: mapping.name,
            type: mapping.type || 'custom',
            unlockRequirement: mapping.unlockRequirement || { type: 'score', value: 0 },
            description: mapping.description || `Custom ${mapping.name} character`
        });

        return true;
    }

    /**
     * Calculate expected sprite dimensions
     * @returns {Object} Expected width and height of the full spritesheet
     */
    getExpectedDimensions() {
        const rows = Math.ceil(this.frameConfig.count / this.frameConfig.perRow);
        const width = this.frameConfig.perRow * (this.frameConfig.width + this.frameConfig.spacing) - this.frameConfig.spacing + (2 * this.frameConfig.margin);
        const height = rows * (this.frameConfig.height + this.frameConfig.spacing) - this.frameConfig.spacing + (2 * this.frameConfig.margin);
        
        return { width, height };
    }

    /**
     * Get frame position for a specific frame index
     * @param {number} frameIndex - Index of the frame
     * @returns {Object} Position with x, y coordinates
     */
    getFramePosition(frameIndex) {
        if (frameIndex >= this.frameConfig.count) {
            throw new Error(`Frame index ${frameIndex} exceeds frame count ${this.frameConfig.count}`);
        }

        const row = Math.floor(frameIndex / this.frameConfig.perRow);
        const col = frameIndex % this.frameConfig.perRow;
        
        const x = col * (this.frameConfig.width + this.frameConfig.spacing) + this.frameConfig.margin;
        const y = row * (this.frameConfig.height + this.frameConfig.spacing) + this.frameConfig.margin;
        
        return { x, y };
    }

    /**
     * Create a deep copy of the configuration
     * @returns {SpriteAssetConfig} Cloned configuration
     */
    clone() {
        return new SpriteAssetConfig({
            key: this.key,
            source: this.source,
            assetUrl: this.assetUrl,
            path: this.path,
            license: this.license,
            attribution: this.attribution,
            frameWidth: this.frameConfig.width,
            frameHeight: this.frameConfig.height,
            frameCount: this.frameConfig.count,
            framesPerRow: this.frameConfig.perRow,
            spacing: this.frameConfig.spacing,
            margin: this.frameConfig.margin,
            characterMappings: this.characterMappings.map(m => ({ ...m })),
            fallback: this.fallback,
            validation: JSON.parse(JSON.stringify(this.validation)),
            performance: JSON.parse(JSON.stringify(this.performance))
        });
    }

    /**
     * Export configuration as JSON
     * @returns {Object} Configuration as plain object
     */
    toJSON() {
        return {
            key: this.key,
            source: this.source,
            assetUrl: this.assetUrl,
            path: this.path,
            license: this.license,
            attribution: this.attribution,
            frameConfig: { ...this.frameConfig },
            characterMappings: [...this.characterMappings],
            fallback: this.fallback,
            validation: { ...this.validation },
            performance: { ...this.performance }
        };
    }

    /**
     * Create configuration from JSON
     * @param {Object} json - Configuration object
     * @returns {SpriteAssetConfig} New configuration instance
     */
    static fromJSON(json) {
        return new SpriteAssetConfig({
            key: json.key,
            source: json.source,
            assetUrl: json.assetUrl,
            path: json.path,
            license: json.license,
            attribution: json.attribution,
            frameWidth: json.frameConfig?.width,
            frameHeight: json.frameConfig?.height,
            frameCount: json.frameConfig?.count,
            framesPerRow: json.frameConfig?.perRow,
            spacing: json.frameConfig?.spacing,
            margin: json.frameConfig?.margin,
            characterMappings: json.characterMappings,
            fallback: json.fallback,
            validation: json.validation,
            performance: json.performance
        });
    }
}

export default SpriteAssetConfig;