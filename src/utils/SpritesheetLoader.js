/**
 * Enhanced SpritesheetLoader with support for external sprite assets
 * Handles downloading, processing, and integration of sprite-based characters
 */

import SpriteAssetConfig from './SpriteAssetConfig.js';
import SpriteFrameExtractor from './SpriteFrameExtractor.js';
import SpriteAssetCache from './SpriteAssetCache.js';
import { SPRITE_CONFIGURATIONS, LOADING_PRIORITY, PERFORMANCE_SETTINGS } from './FreeSpriteConfigs.js';

class SpritesheetLoader {
    constructor(options = {}) {
        this.cache = new SpriteAssetCache({
            maxCacheSize: options.maxCacheSize || 20,
            cacheExpiry: PERFORMANCE_SETTINGS.cacheExpiry,
            enablePersistent: options.enablePersistent !== false
        });
        
        this.frameExtractor = new SpriteFrameExtractor();
        this.loadedSpritesheets = new Map();
        this.processingQueue = [];
        this.isProcessing = false;
        
        // Loading state
        this.loadingState = {
            total: 0,
            loaded: 0,
            failed: 0,
            currentAsset: null
        };
        
        // Event callbacks
        this.onProgress = options.onProgress || null;
        this.onAssetLoaded = options.onAssetLoaded || null;
        this.onError = options.onError || null;
        
        // Performance settings
        this.maxConcurrentLoads = PERFORMANCE_SETTINGS.maxConcurrentLoads;
        this.loadTimeout = PERFORMANCE_SETTINGS.loadTimeout;
        this.retryAttempts = PERFORMANCE_SETTINGS.retryAttempts;
        
        // Legacy compatibility - store registered configurations
        this.registeredConfigs = new Map();
    }

    /**
     * Load all sprite configurations in priority order
     * @param {Object} options - Loading options
     * @returns {Promise<Object>} Loading results
     */
    async loadAllSprites(options = {}) {
        const {
            loadPrimary = true,
            loadSecondary = true,
            enableFallback = true
        } = options;

        const results = {
            success: [],
            failed: [],
            fallbacks: [],
            totalLoaded: 0,
            statistics: null
        };

        try {
            // Prepare loading queue
            const loadingQueue = [];
            
            if (loadPrimary) {
                loadingQueue.push(...SPRITE_CONFIGURATIONS.primary);
            }
            
            if (loadSecondary) {
                loadingQueue.push(...SPRITE_CONFIGURATIONS.secondary);
            }

            // Sort by priority
            loadingQueue.sort((a, b) => {
                const aPriority = LOADING_PRIORITY.indexOf(a.key);
                const bPriority = LOADING_PRIORITY.indexOf(b.key);
                return aPriority - bPriority;
            });

            this.loadingState.total = loadingQueue.length;
            this.loadingState.loaded = 0;
            this.loadingState.failed = 0;

            // Load assets with concurrency control
            const batches = this.createLoadingBatches(loadingQueue);
            
            for (const batch of batches) {
                const batchResults = await Promise.allSettled(
                    batch.map(config => this.loadSpriteAsset(config))
                );

                for (let index = 0; index < batchResults.length; index++) {
                    const result = batchResults[index];
                    const config = batch[index];
                    
                    if (result.status === 'fulfilled') {
                        results.success.push({
                            config: config.key,
                            data: result.value
                        });
                        this.loadingState.loaded++;
                    } else {
                        results.failed.push({
                            config: config.key,
                            error: result.reason.message
                        });
                        this.loadingState.failed++;
                        
                        // Try fallback if enabled
                        if (enableFallback) {
                            try {
                                const fallbackResult = await this.loadFallbackAsset(config);
                                results.fallbacks.push({
                                    config: config.key,
                                    data: fallbackResult
                                });
                            } catch (fallbackError) {
                                console.warn(`Fallback failed for ${config.key}:`, fallbackError);
                            }
                        }
                    }
                }
            }

            results.totalLoaded = results.success.length + results.fallbacks.length;
            results.statistics = this.getLoadingStatistics();

            return results;
        } catch (error) {
            console.error('Failed to load sprite assets:', error);
            throw error;
        }
    }

    /**
     * Load a specific sprite asset
     * @param {SpriteAssetConfig} config - Sprite asset configuration
     * @returns {Promise<Object>} Loaded asset data
     */
    async loadSpriteAsset(config) {
        try {
            this.loadingState.currentAsset = config.key;
            
            if (this.onProgress) {
                this.onProgress({
                    type: 'asset-start',
                    asset: config.key,
                    progress: this.loadingState.loaded / this.loadingState.total
                });
            }

            // Validate configuration
            const validation = config.validate();
            if (!validation.valid) {
                throw new Error(`Invalid configuration: ${validation.errors.join(', ')}`);
            }

            let assetData;
            
            switch (config.source) {
                case 'external':
                    assetData = await this.loadExternalAsset(config);
                    break;
                case 'procedural':
                    assetData = await this.generateProceduralAsset(config);
                    break;
                case 'hybrid':
                    assetData = await this.loadHybridAsset(config);
                    break;
                default:
                    throw new Error(`Unsupported source type: ${config.source}`);
            }

            // Process and extract frames
            const processedData = await this.processAssetData(assetData, config);
            
            // Store in loaded spritesheets
            this.loadedSpritesheets.set(config.key, {
                config,
                data: processedData,
                loadedAt: Date.now()
            });

            if (this.onAssetLoaded) {
                this.onAssetLoaded({
                    config: config.key,
                    data: processedData,
                    characterCount: config.characterMappings.length
                });
            }

            return processedData;
        } catch (error) {
            if (this.onError) {
                this.onError({
                    asset: config.key,
                    error: error.message
                });
            }
            throw error;
        }
    }

    /**
     * Load external sprite asset from URL
     * @param {SpriteAssetConfig} config - Configuration
     * @returns {Promise<Object>} Asset data
     */
    async loadExternalAsset(config) {
        try {
            // Check cache first
            const cached = await this.cache.getAsset(config.assetUrl);
            if (cached) {
                return this.createImageFromDataUrl(cached.dataUrl);
            }

            // Download the asset
            const downloadResult = await this.cache.downloadAndCacheAsset(config.assetUrl, {
                timeout: this.loadTimeout,
                retries: this.retryAttempts
            });

            return this.createImageFromDataUrl(downloadResult.dataUrl);
        } catch (error) {
            throw new Error(`Failed to load external asset ${config.assetUrl}: ${error.message}`);
        }
    }

    /**
     * Generate procedural sprite asset
     * @param {SpriteAssetConfig} config - Configuration
     * @returns {Promise<HTMLCanvasElement>} Generated canvas
     */
    async generateProceduralAsset(config) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        const expectedDimensions = config.getExpectedDimensions();
        canvas.width = expectedDimensions.width;
        canvas.height = expectedDimensions.height;

        // Generate frames based on character mappings
        for (let i = 0; i < config.characterMappings.length; i++) {
            const mapping = config.characterMappings[i];
            const position = config.getFramePosition(mapping.frame);
            
            this.generateCharacterFrame(
                ctx,
                position,
                config.frameConfig,
                mapping
            );
        }

        return canvas;
    }

    /**
     * Load hybrid asset (combination of external and procedural)
     * @param {SpriteAssetConfig} config - Configuration
     * @returns {Promise<HTMLCanvasElement>} Combined asset
     */
    async loadHybridAsset(config) {
        try {
            // Try external first
            return await this.loadExternalAsset(config);
        } catch (externalError) {
            console.warn(`External asset failed for ${config.key}, using procedural:`, externalError.message);
            return await this.generateProceduralAsset(config);
        }
    }

    /**
     * Process asset data and extract frames
     * @param {HTMLImageElement|HTMLCanvasElement} assetData - Raw asset data
     * @param {SpriteAssetConfig} config - Configuration
     * @returns {Promise<Object>} Processed data
     */
    async processAssetData(assetData, config) {
        try {
            // Extract individual frames
            const frames = await this.frameExtractor.extractFrames(assetData, config);
            
            // Process frames with enhancements
            const processedFrames = await this.frameExtractor.processFrames(frames, {
                targetSize: 64,
                enhanceQuality: true,
                normalizeSize: true,
                addEffects: false
            });

            // Validate extracted frames
            const validation = this.frameExtractor.validateFrames(processedFrames, config);
            if (!validation.valid) {
                console.warn(`Frame validation issues for ${config.key}:`, validation.errors);
            }

            // Create sprite atlas for performance
            const atlas = await this.frameExtractor.createSpriteAtlas(processedFrames, {
                frameSize: 64,
                framesPerRow: Math.ceil(Math.sqrt(processedFrames.length))
            });

            return {
                frames: processedFrames,
                atlas,
                config: config.toJSON(),
                validation,
                processedAt: Date.now()
            };
        } catch (error) {
            throw new Error(`Failed to process asset ${config.key}: ${error.message}`);
        }
    }

    /**
     * Generate a character frame procedurally
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} position - Frame position
     * @param {Object} frameConfig - Frame configuration
     * @param {Object} mapping - Character mapping
     */
    generateCharacterFrame(ctx, position, frameConfig, mapping) {
        const centerX = position.x + frameConfig.width / 2;
        const centerY = position.y + frameConfig.height / 2;
        const size = Math.min(frameConfig.width, frameConfig.height) * 0.8;

        // Set up drawing style based on character type
        ctx.save();
        ctx.translate(centerX, centerY);

        switch (mapping.type) {
            case 'geometric':
                this.drawGeometricCharacter(ctx, mapping.skinId, size);
                break;
            case 'animal':
                this.drawAnimalCharacter(ctx, mapping.skinId, size);
                break;
            case 'retro':
                this.drawRetroCharacter(ctx, mapping.skinId, size);
                break;
            default:
                this.drawDefaultCharacter(ctx, mapping.skinId, size);
        }

        ctx.restore();
    }

    /**
     * Draw geometric character
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {string} skinId - Skin ID
     * @param {number} size - Character size
     */
    drawGeometricCharacter(ctx, skinId, size) {
        const radius = size / 2;
        
        // Set colors based on skin ID
        const colors = this.getCharacterColors(skinId);
        
        ctx.fillStyle = colors.primary;
        ctx.strokeStyle = colors.secondary;
        ctx.lineWidth = 2;

        switch (skinId) {
            case 'circle_enhanced':
                ctx.beginPath();
                ctx.arc(0, 0, radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                break;
                
            case 'square_enhanced':
                ctx.fillRect(-radius, -radius, size, size);
                ctx.strokeRect(-radius, -radius, size, size);
                break;
                
            case 'triangle_enhanced':
                ctx.beginPath();
                ctx.moveTo(0, -radius);
                ctx.lineTo(-radius * 0.866, radius * 0.5);
                ctx.lineTo(radius * 0.866, radius * 0.5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;
                
            case 'diamond_enhanced':
                ctx.beginPath();
                ctx.moveTo(0, -radius);
                ctx.lineTo(radius, 0);
                ctx.lineTo(0, radius);
                ctx.lineTo(-radius, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                break;
                
            case 'star':
                this.drawStar(ctx, 0, 0, 5, radius, radius * 0.5);
                ctx.fill();
                ctx.stroke();
                break;
                
            case 'hexagon':
                this.drawPolygon(ctx, 0, 0, 6, radius);
                ctx.fill();
                ctx.stroke();
                break;
        }
    }

    /**
     * Draw animal character (simplified representations)
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {string} skinId - Skin ID
     * @param {number} size - Character size
     */
    drawAnimalCharacter(ctx, skinId, size) {
        const radius = size / 2;
        const colors = this.getCharacterColors(skinId);
        
        ctx.fillStyle = colors.primary;
        ctx.strokeStyle = colors.secondary;
        ctx.lineWidth = 1;

        switch (skinId) {
            case 'cat':
                // Cat body (circle)
                ctx.beginPath();
                ctx.arc(0, 0, radius * 0.8, 0, Math.PI * 2);
                ctx.fill();
                // Cat ears (triangles)
                ctx.beginPath();
                ctx.moveTo(-radius * 0.4, -radius * 0.8);
                ctx.lineTo(-radius * 0.2, -radius * 0.4);
                ctx.lineTo(-radius * 0.6, -radius * 0.4);
                ctx.closePath();
                ctx.moveTo(radius * 0.4, -radius * 0.8);
                ctx.lineTo(radius * 0.6, -radius * 0.4);
                ctx.lineTo(radius * 0.2, -radius * 0.4);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'bird':
                // Bird body (oval)
                ctx.beginPath();
                ctx.ellipse(0, 0, radius * 0.6, radius * 0.8, 0, 0, Math.PI * 2);
                ctx.fill();
                // Bird beak (triangle)
                ctx.beginPath();
                ctx.moveTo(radius * 0.6, 0);
                ctx.lineTo(radius * 0.9, -radius * 0.2);
                ctx.lineTo(radius * 0.9, radius * 0.2);
                ctx.closePath();
                ctx.fill();
                break;
                
            default:
                // Default animal (circle with simple features)
                ctx.beginPath();
                ctx.arc(0, 0, radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
        }
    }

    /**
     * Draw retro character
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {string} skinId - Skin ID
     * @param {number} size - Character size
     */
    drawRetroCharacter(ctx, skinId, size) {
        const colors = this.getCharacterColors(skinId);
        ctx.fillStyle = colors.primary;
        
        // Pixel-perfect grid-based drawing
        const pixelSize = size / 8;
        
        switch (skinId) {
            case 'pacman':
                // Draw Pac-Man style character
                this.drawPixelPattern(ctx, [
                    '00111100',
                    '01111110',
                    '11111111',
                    '11110000',
                    '11110000',
                    '11111111',
                    '01111110',
                    '00111100'
                ], pixelSize, colors.primary);
                break;
                
            case 'invader':
                // Draw Space Invader style
                this.drawPixelPattern(ctx, [
                    '00100100',
                    '00111100',
                    '01111110',
                    '11011011',
                    '11111111',
                    '01011010',
                    '10100101',
                    '01000010'
                ], pixelSize, colors.primary);
                break;
                
            default:
                // Default retro block
                ctx.fillRect(-size/2, -size/2, size, size);
        }
    }

    /**
     * Draw default character
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {string} skinId - Skin ID
     * @param {number} size - Character size
     */
    drawDefaultCharacter(ctx, skinId, size) {
        const colors = this.getCharacterColors(skinId);
        ctx.fillStyle = colors.primary;
        ctx.strokeStyle = colors.secondary;
        ctx.lineWidth = 2;
        
        const radius = size / 2;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    /**
     * Get character colors based on skin ID
     * @param {string} skinId - Skin ID
     * @returns {Object} Color scheme
     */
    getCharacterColors(skinId) {
        const colorSchemes = {
            circle_enhanced: { primary: '#ffffff', secondary: '#cccccc' },
            square_enhanced: { primary: '#00ff00', secondary: '#00aa00' },
            triangle_enhanced: { primary: '#0080ff', secondary: '#0040aa' },
            diamond_enhanced: { primary: '#ff80ff', secondary: '#aa00aa' },
            star: { primary: '#ffff00', secondary: '#cccc00' },
            hexagon: { primary: '#ff8000', secondary: '#cc6600' },
            cat: { primary: '#ffa500', secondary: '#cc8400' },
            dog: { primary: '#8b4513', secondary: '#654321' },
            bird: { primary: '#4169e1', secondary: '#2e4bc7' },
            fish: { primary: '#00ced1', secondary: '#00a5a8' },
            butterfly: { primary: '#ff69b4', secondary: '#cc5490' },
            bee: { primary: '#ffd700', secondary: '#ccac00' },
            pacman: { primary: '#ffff00', secondary: '#cccc00' },
            invader: { primary: '#00ff00', secondary: '#00cc00' },
            mushroom: { primary: '#ff0000', secondary: '#cc0000' },
            coin: { primary: '#ffd700', secondary: '#b8860b' }
        };
        
        return colorSchemes[skinId] || { primary: '#ffffff', secondary: '#cccccc' };
    }

    /**
     * Draw star shape
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} cx - Center X
     * @param {number} cy - Center Y
     * @param {number} spikes - Number of spikes
     * @param {number} outerRadius - Outer radius
     * @param {number} innerRadius - Inner radius
     */
    drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        const step = Math.PI / spikes;

        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);
        
        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;

            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }
        
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
    }

    /**
     * Draw polygon
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} cx - Center X
     * @param {number} cy - Center Y
     * @param {number} sides - Number of sides
     * @param {number} radius - Radius
     */
    drawPolygon(ctx, cx, cy, sides, radius) {
        const angle = (Math.PI * 2) / sides;
        
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
            const x = cx + radius * Math.cos(i * angle - Math.PI / 2);
            const y = cy + radius * Math.sin(i * angle - Math.PI / 2);
            
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
    }

    /**
     * Draw pixel pattern
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Array} pattern - Pattern array
     * @param {number} pixelSize - Size of each pixel
     * @param {string} color - Fill color
     */
    drawPixelPattern(ctx, pattern, pixelSize, color) {
        ctx.fillStyle = color;
        
        for (let y = 0; y < pattern.length; y++) {
            for (let x = 0; x < pattern[y].length; x++) {
                if (pattern[y][x] === '1') {
                    const pixelX = (x - pattern[y].length / 2) * pixelSize;
                    const pixelY = (y - pattern.length / 2) * pixelSize;
                    ctx.fillRect(pixelX, pixelY, pixelSize, pixelSize);
                }
            }
        }
    }

    /**
     * Create image from data URL
     * @param {string} dataUrl - Data URL
     * @returns {Promise<HTMLImageElement>} Image element
     */
    createImageFromDataUrl(dataUrl) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = dataUrl;
        });
    }

    /**
     * Create loading batches for concurrency control
     * @param {Array} configs - Configuration array
     * @returns {Array} Array of batches
     */
    createLoadingBatches(configs) {
        const batches = [];
        for (let i = 0; i < configs.length; i += this.maxConcurrentLoads) {
            batches.push(configs.slice(i, i + this.maxConcurrentLoads));
        }
        return batches;
    }

    /**
     * Load fallback asset when primary fails
     * @param {SpriteAssetConfig} config - Original configuration
     * @returns {Promise<Object>} Fallback asset data
     */
    async loadFallbackAsset(config) {
        // Create a procedural version of the asset
        const fallbackConfig = config.clone();
        fallbackConfig.source = 'procedural';
        
        return await this.generateProceduralAsset(fallbackConfig);
    }

    /**
     * Get loading statistics
     * @returns {Object} Statistics
     */
    getLoadingStatistics() {
        return {
            ...this.loadingState,
            loadedConfigurations: Array.from(this.loadedSpritesheets.keys()),
            cacheStatistics: this.cache.getStatistics(),
            successRate: this.loadingState.total > 0 ? 
                (this.loadingState.loaded / this.loadingState.total) * 100 : 0
        };
    }

    /**
     * Get loaded spritesheet data
     * @param {string} key - Spritesheet key
     * @returns {Object|null} Spritesheet data or null if not found
     */
    getLoadedSpritesheet(key) {
        return this.loadedSpritesheets.get(key) || null;
    }

    /**
     * Get all loaded spritesheets
     * @returns {Map} Map of loaded spritesheets
     */
    getAllLoadedSpritesheets() {
        return new Map(this.loadedSpritesheets);
    }

    /**
     * Clear all loaded spritesheets and cache
     */
    clearAll() {
        this.loadedSpritesheets.clear();
        this.cache.clearCache(true);
        this.frameExtractor.dispose();
        
        // Reset loading state
        this.loadingState = {
            total: 0,
            loaded: 0,
            failed: 0,
            currentAsset: null
        };
    }

    /**
     * Preload high-priority assets
     * @returns {Promise<Object>} Preload results
     */
    async preloadHighPriorityAssets() {
        const highPriorityConfigs = SPRITE_CONFIGURATIONS.primary;
        
        return await this.loadAllSprites({
            loadPrimary: true,
            loadSecondary: false,
            enableFallback: true
        });
    }

    // Legacy compatibility methods for BootScene integration
    
    /**
     * Register a spritesheet configuration (compatibility method for BootScene)
     * @param {Object} config - Legacy configuration format from BootScene
     * @returns {SpriteAssetConfig} Created sprite asset configuration
     */
    registerConfiguration(config) {
        try {
            // Validate legacy configuration format
            const validation = this.validateLegacyConfig(config);
            if (!validation.valid) {
                throw new Error(`Invalid legacy configuration: ${validation.errors.join(', ')}`);
            }

            // Convert legacy format to SpriteAssetConfig format
            const spriteConfig = new SpriteAssetConfig({
                key: config.key,
                source: config.source || 'procedural',
                frameWidth: config.frameWidth,
                frameHeight: config.frameHeight,
                frameCount: config.frameCount,
                framesPerRow: config.framesPerRow || config.frameCount,
                spacing: config.spacing || 0,
                margin: config.margin || 0,
                fallback: config.fallback || 'procedural',
                characterMappings: this.generateDefaultCharacterMappings(config)
            });

            // Store configuration for later loading
            this.registeredConfigs.set(config.key, spriteConfig);
            
            console.log(`Registered legacy configuration: ${config.key}`);
            return spriteConfig;
        } catch (error) {
            console.error(`Failed to register configuration ${config.key}:`, error);
            throw error;
        }
    }

    /**
     * Load all registered configurations (compatibility method for BootScene)
     * @returns {Promise<Array>} Loading results in legacy format
     */
    async loadAll() {
        try {
            if (!this.registeredConfigs || this.registeredConfigs.size === 0) {
                console.warn('No configurations registered, using default sprite configs');
                return this.loadAllSprites();
            }

            const configArray = Array.from(this.registeredConfigs.values());
            const results = [];

            console.log(`Loading ${configArray.length} registered configurations...`);
            
            for (const config of configArray) {
                try {
                    const result = await this.loadSpriteAsset(config);
                    results.push({ 
                        status: 'fulfilled', 
                        value: result,
                        config: config.key
                    });
                    console.log(`✓ Successfully loaded: ${config.key}`);
                } catch (error) {
                    console.warn(`✗ Failed to load ${config.key}:`, error.message);
                    results.push({ 
                        status: 'rejected', 
                        reason: error,
                        config: config.key
                    });
                }
            }

            return results;
        } catch (error) {
            console.error('Failed to load registered configurations:', error);
            throw error;
        }
    }

    /**
     * Check if a specific configuration is loaded
     * @param {string} key - Configuration key
     * @returns {boolean} True if loaded
     */
    isLoaded(key) {
        return this.loadedSpritesheets.has(key);
    }

    /**
     * Get configuration for a specific key
     * @param {string} key - Configuration key
     * @returns {Object|null} Configuration or null if not found
     */
    getConfiguration(key) {
        const spritesheet = this.loadedSpritesheets.get(key);
        if (spritesheet && spritesheet.config) {
            return {
                key: spritesheet.config.key,
                frameWidth: spritesheet.config.frameConfig.width,
                frameHeight: spritesheet.config.frameConfig.height,
                frameCount: spritesheet.config.frameConfig.count
            };
        }
        return null;
    }

    /**
     * Validate legacy configuration format from BootScene
     * @param {Object} config - Configuration to validate
     * @returns {Object} Validation result
     */
    validateLegacyConfig(config) {
        const errors = [];
        
        if (!config.key) errors.push('Missing required field: key');
        if (!config.frameWidth || config.frameWidth <= 0) errors.push('Missing or invalid frameWidth');
        if (!config.frameHeight || config.frameHeight <= 0) errors.push('Missing or invalid frameHeight');
        if (!config.frameCount || config.frameCount <= 0) errors.push('Missing or invalid frameCount');
        
        return {
            valid: errors.length === 0,
            errors
        };
    }

    /**
     * Generate default character mappings for legacy configurations
     * @param {Object} config - Legacy configuration
     * @returns {Array} Character mappings
     */
    generateDefaultCharacterMappings(config) {
        const mappings = [];
        const frameCount = config.frameCount || 5;
        
        const defaultSkins = [
            { id: 'circle_enhanced', name: 'Circle', type: 'geometric' },
            { id: 'square_enhanced', name: 'Square', type: 'geometric' },
            { id: 'triangle_enhanced', name: 'Triangle', type: 'geometric' },
            { id: 'diamond_enhanced', name: 'Diamond', type: 'geometric' },
            { id: 'star', name: 'Star', type: 'geometric' }
        ];
        
        for (let i = 0; i < Math.min(frameCount, defaultSkins.length); i++) {
            const skin = defaultSkins[i];
            mappings.push({
                frame: i,
                skinId: skin.id,
                name: skin.name,
                type: skin.type,
                unlockRequirement: { type: 'score', value: i * 100 },
                description: `${skin.name} character`
            });
        }
        
        return mappings;
    }
}

export default SpritesheetLoader;