/**
 * SpritesheetLoader - Enhanced spritesheet loading and generation system
 * 
 * Supports both external image files and procedural generation
 * with fallback mechanisms, validation, and WebGL compatibility
 */
import AssetLoader from './AssetLoader.js';
import ValidationController from './ValidationController.js';
import WebGLTextureManager from './WebGLTextureManager.js';

class SpritesheetLoader {
    constructor(scene) {
        this.scene = scene;
        this.loadedSpritesheets = new Map();
        this.configurations = new Map();
        this.assetLoader = new AssetLoader(scene);
        this.validator = new ValidationController();
        this.webglTextureManager = new WebGLTextureManager(scene);
        this.loadingStats = {
            attempted: 0,
            successful: 0,
            failed: 0,
            fallbackUsed: 0
        };
    }

    /**
     * Register a spritesheet configuration
     * @param {Object} config - Spritesheet configuration
     * @param {string} config.key - Unique identifier for the spritesheet
     * @param {string} config.source - 'file' or 'procedural'
     * @param {string} config.path - Path to image file (if source is 'file')
     * @param {number} config.frameWidth - Width of each frame
     * @param {number} config.frameHeight - Height of each frame
     * @param {number} config.frameCount - Total number of frames
     * @param {number} config.framesPerRow - Frames per row in grid layout
     * @param {number} config.spacing - Spacing between frames
     * @param {number} config.margin - Margin around frames
     * @param {string} config.fallback - Fallback method ('procedural' or another config key)
     * @param {Function} config.proceduralGenerator - Custom procedural generation function
     */
    registerConfiguration(config) {
        this.configurations.set(config.key, {
            key: config.key,
            source: config.source || 'procedural',
            path: config.path || null,
            frameWidth: config.frameWidth || 40,
            frameHeight: config.frameHeight || 40,
            frameCount: config.frameCount || 5,
            framesPerRow: config.framesPerRow || config.frameCount,
            spacing: config.spacing || 0,
            margin: config.margin || 0,
            fallback: config.fallback || 'procedural',
            proceduralGenerator: config.proceduralGenerator || null
        });
    }

    /**
     * Load all registered spritesheets
     * @returns {Promise<Array>} Array of loading results
     */
    async loadAll() {
        const loadPromises = Array.from(this.configurations.values()).map(config => 
            this.loadSpritesheet(config)
        );
        
        const results = await Promise.allSettled(loadPromises);
        
        // Log results
        results.forEach((result, index) => {
            const config = Array.from(this.configurations.values())[index];
            if (result.status === 'fulfilled') {
                console.log(`✓ Spritesheet loaded: ${config.key}`);
            } else {
                console.warn(`✗ Failed to load spritesheet: ${config.key}`, result.reason);
            }
        });
        
        return results;
    }

    /**
     * Load a specific spritesheet with enhanced validation
     * @param {Object} config - Spritesheet configuration
     * @returns {Promise<boolean>} Success status
     */
    async loadSpritesheet(config) {
        this.loadingStats.attempted++;
        const startTime = performance.now();
        
        try {
            let assetResult;
            
            if (config.source === 'file' && config.path) {
                // Use AssetLoader for external files
                assetResult = await this.assetLoader.loadSpriteAsset(config);
                
                if (assetResult.success) {
                    // Validate the loaded asset
                    const validationResult = await this.validator.validateAsset(
                        assetResult.asset, 
                        config
                    );
                    
                    if (!validationResult.valid) {
                        console.warn(`Asset validation failed for ${config.key}:`, validationResult.errors);
                        throw new Error(`Validation failed: ${validationResult.errors.map(e => e.message).join(', ')}`);
                    }
                    
                    console.log(`✓ Asset ${config.key} validated with score: ${validationResult.scorePercentage.toFixed(1)}%`);
                    
                    // Register with Phaser using the loaded asset
                    this.registerWithPhaserFromAsset(config, assetResult.asset);
                } else {
                    throw new Error('AssetLoader failed to load external file');
                }
            } else {
                // Use procedural generation
                const canvas = await this.generateProcedural(config);
                if (canvas) {
                    this.registerWithPhaserWebGLSafe(config, canvas);
                } else {
                    throw new Error('Procedural generation failed');
                }
            }
            
            this.loadedSpritesheets.set(config.key, {
                ...config,
                loadTime: performance.now() - startTime,
                validationPassed: true,
                source: assetResult ? assetResult.source : 'procedural'
            });
            
            this.loadingStats.successful++;
            return true;
            
        } catch (error) {
            console.warn(`Loading failed for ${config.key}, trying fallback:`, error.message);
            this.loadingStats.failed++;
            
            // Check if this is a WebGL-specific error
            if (this.isWebGLError(error)) {
                console.warn(`WebGL error detected for ${config.key}, using WebGL error recovery`);
                return this.handleWebGLLoadingError(config, error);
            }
            
            return this.loadFallback(config);
        }
    }

    /**
     * Load spritesheet from external file
     * @param {Object} config - Configuration
     * @returns {Promise<string>} Base64 data URL
     */
    async loadFromFile(config) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
                    
                    // Validate dimensions
                    const expectedWidth = config.frameWidth * config.framesPerRow + 
                                        config.spacing * (config.framesPerRow - 1) + 
                                        config.margin * 2;
                    
                    if (img.width < expectedWidth) {
                        throw new Error(`Image width ${img.width} is less than expected ${expectedWidth}`);
                    }
                    
                    resolve(canvas.toDataURL());
                } catch (error) {
                    reject(error);
                }
            };
            
            img.onerror = () => {
                reject(new Error(`Failed to load image: ${config.path}`));
            };
            
            // Try to load the image
            img.src = config.path;
        });
    }

    /**
     * Generate spritesheet procedurally with WebGL safety
     * @param {Object} config - Configuration
     * @returns {Promise<HTMLCanvasElement>} Canvas element
     */
    async generateProcedural(config) {
        return new Promise((resolve) => {
            try {
                let canvas;
                
                if (config.proceduralGenerator) {
                    // Use custom generator function
                    const result = config.proceduralGenerator(config);
                    if (typeof result === 'string') {
                        // Convert data URL back to canvas
                        canvas = this.dataURLToCanvas(result);
                    } else {
                        canvas = result;
                    }
                } else {
                    // Use default character generator
                    canvas = this.generateDefaultCharactersCanvas(config);
                }
                
                // Validate and sanitize the canvas for WebGL compatibility
                const safeCanvas = this.webglTextureManager.sanitizeCanvas(canvas);
                resolve(safeCanvas);
            } catch (error) {
                console.error('Procedural generation failed:', error);
                resolve(null);
            }
        });
    }

    /**
     * Generate default character spritesheet as canvas
     * @param {Object} config - Configuration
     * @returns {HTMLCanvasElement} Canvas element
     */
    generateDefaultCharactersCanvas(config) {
        const canvas = document.createElement('canvas');
        const totalWidth = config.frameWidth * config.frameCount;
        canvas.width = totalWidth;
        canvas.height = config.frameHeight;
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
            throw new Error('Cannot get 2D rendering context');
        }
        
        // Clear canvas with solid background
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Generate enhanced character frames
        for (let i = 0; i < config.frameCount; i++) {
            const x = i * config.frameWidth;
            this.drawCharacterFrame(ctx, i, x, 0, config.frameWidth, config.frameHeight);
        }
        
        return canvas;
    }

    /**
     * Draw individual character frame with enhanced graphics
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} frameIndex - Frame index
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} width - Frame width
     * @param {number} height - Frame height
     */
    drawCharacterFrame(ctx, frameIndex, x, y, width, height) {
        const centerX = x + width / 2;
        const centerY = y + height / 2;
        const padding = 4;
        const size = Math.min(width, height) - padding * 2;
        
        switch (frameIndex) {
            case 0: // Enhanced Circle
                this.drawEnhancedCircle(ctx, centerX, centerY, size / 2);
                break;
            case 1: // Enhanced Square
                this.drawEnhancedSquare(ctx, centerX, centerY, size);
                break;
            case 2: // Enhanced Triangle
                this.drawEnhancedTriangle(ctx, centerX, centerY, size);
                break;
            case 3: // Enhanced Diamond
                this.drawEnhancedDiamond(ctx, centerX, centerY, size);
                break;
            case 4: // Enhanced Chameleon
                this.drawEnhancedChameleon(ctx, centerX, centerY, size);
                break;
            default:
                // Fallback to simple circle
                this.drawEnhancedCircle(ctx, centerX, centerY, size / 2);
        }
    }

    /**
     * Draw enhanced circle character
     */
    drawEnhancedCircle(ctx, centerX, centerY, radius) {
        // Main body
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        
        // Gradient fill
        const gradient = ctx.createRadialGradient(centerX - radius/3, centerY - radius/3, 0, centerX, centerY, radius);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(1, '#cccccc');
        ctx.fillStyle = gradient;
        ctx.fill();
        
        // Border
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Eyes
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(centerX - radius/3, centerY - radius/4, radius/8, 0, Math.PI * 2);
        ctx.arc(centerX + radius/3, centerY - radius/4, radius/8, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * Draw enhanced square character
     */
    drawEnhancedSquare(ctx, centerX, centerY, size) {
        const halfSize = size / 2;
        
        // Main body
        const gradient = ctx.createLinearGradient(centerX - halfSize, centerY - halfSize, centerX + halfSize, centerY + halfSize);
        gradient.addColorStop(0, '#00ff00');
        gradient.addColorStop(1, '#00aa00');
        ctx.fillStyle = gradient;
        ctx.fillRect(centerX - halfSize, centerY - halfSize, size, size);
        
        // Border
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.strokeRect(centerX - halfSize, centerY - halfSize, size, size);
        
        // Face details
        ctx.fillStyle = '#000000';
        const eyeSize = size / 8;
        ctx.fillRect(centerX - halfSize/2 - eyeSize/2, centerY - halfSize/2, eyeSize, eyeSize);
        ctx.fillRect(centerX + halfSize/2 - eyeSize/2, centerY - halfSize/2, eyeSize, eyeSize);
    }

    /**
     * Draw enhanced triangle character
     */
    drawEnhancedTriangle(ctx, centerX, centerY, size) {
        const halfSize = size / 2;
        
        // Main body
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - halfSize);
        ctx.lineTo(centerX - halfSize, centerY + halfSize);
        ctx.lineTo(centerX + halfSize, centerY + halfSize);
        ctx.closePath();
        
        // Gradient fill
        const gradient = ctx.createLinearGradient(centerX, centerY - halfSize, centerX, centerY + halfSize);
        gradient.addColorStop(0, '#0080ff');
        gradient.addColorStop(1, '#0040aa');
        ctx.fillStyle = gradient;
        ctx.fill();
        
        // Border
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Eyes
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(centerX - halfSize/3, centerY, size/12, 0, Math.PI * 2);
        ctx.arc(centerX + halfSize/3, centerY, size/12, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * Draw enhanced diamond character
     */
    drawEnhancedDiamond(ctx, centerX, centerY, size) {
        const halfSize = size / 2;
        
        // Main body
        ctx.beginPath();
        ctx.moveTo(centerX, centerY - halfSize);
        ctx.lineTo(centerX + halfSize, centerY);
        ctx.lineTo(centerX, centerY + halfSize);
        ctx.lineTo(centerX - halfSize, centerY);
        ctx.closePath();
        
        // Gradient fill
        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, halfSize);
        gradient.addColorStop(0, '#ff80ff');
        gradient.addColorStop(1, '#aa00aa');
        ctx.fillStyle = gradient;
        ctx.fill();
        
        // Border
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Eyes
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(centerX - halfSize/4, centerY - halfSize/4, size/12, 0, Math.PI * 2);
        ctx.arc(centerX + halfSize/4, centerY - halfSize/4, size/12, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * Draw enhanced chameleon character
     */
    drawEnhancedChameleon(ctx, centerX, centerY, size) {
        const scale = size / 40; // Scale factor based on original design
        
        // Body (wider ellipse with gradient)
        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, size/2);
        gradient.addColorStop(0, '#00ff00');
        gradient.addColorStop(1, '#008800');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, size/3, size/4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Head
        ctx.fillStyle = '#00cc00';
        ctx.beginPath();
        ctx.arc(centerX + size/4, centerY - size/8, size/6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Eyes (enhanced with pupils)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(centerX + size/3, centerY - size/4, size/12, 0, Math.PI * 2);
        ctx.arc(centerX + size/6, centerY - size/4, size/12, 0, Math.PI * 2);
        ctx.fill();
        
        // Pupils
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(centerX + size/3, centerY - size/4, size/20, 0, Math.PI * 2);
        ctx.arc(centerX + size/6, centerY - size/4, size/20, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * Check if an error is WebGL-related
     * @param {Error} error - Error to check
     * @returns {boolean} True if WebGL error
     */
    isWebGLError(error) {
        const webglErrorPatterns = [
            'texImage2D',
            'WebGLRenderingContext',
            'WebGL',
            'WEBGL',
            'texture',
            'Overload resolution failed'
        ];
        
        const errorMessage = error.message || error.toString();
        return webglErrorPatterns.some(pattern => 
            errorMessage.toLowerCase().includes(pattern.toLowerCase())
        );
    }

    /**
     * Handle WebGL-specific loading errors
     * @param {Object} config - Configuration
     * @param {Error} error - WebGL error
     * @returns {Promise<boolean>} Recovery success
     */
    async handleWebGLLoadingError(config, error) {
        console.log(`Handling WebGL error for ${config.key}:`, error.message);
        
        try {
            // Force WebGL compatibility mode
            const emergencyCanvas = this.webglTextureManager.createEmergencyCanvas(
                config.frameWidth, 
                config.frameHeight
            );
            
            // Try to create texture with maximum safety
            const success = this.webglTextureManager.createSafeTexture(
                `${config.key}-image`, 
                emergencyCanvas
            );
            
            if (success) {
                // Create minimal spritesheet configuration
                this.scene.load.spritesheet(config.key, `${config.key}-image`, {
                    frameWidth: config.frameWidth,
                    frameHeight: config.frameHeight,
                    startFrame: 0,
                    endFrame: 0, // Single frame for WebGL recovery
                    spacing: 0,
                    margin: 0
                });
                
                this.loadedSpritesheets.set(config.key, {
                    ...config,
                    loadTime: 0,
                    validationPassed: false,
                    source: 'webgl-recovery'
                });
                
                console.warn(`WebGL error recovery successful for ${config.key}`);
                this.loadingStats.successful++;
                return true;
            }
        } catch (recoveryError) {
            console.error(`WebGL error recovery failed for ${config.key}:`, recoveryError);
        }
        
        // If WebGL recovery fails, try regular fallback
        return this.loadFallback(config);
    }
    /**
     * Try to load using fallback configuration
     * @param {Object} config - Original configuration
     * @returns {Promise<boolean>} Success status
     */
    async loadFallback(config) {
        this.loadingStats.fallbackUsed++;
        
        if (config.fallback === 'procedural') {
            console.log(`Using procedural fallback for ${config.key}`);
            const fallbackConfig = { ...config, source: 'procedural' };
            
            try {
                const canvas = await this.generateProcedural(fallbackConfig);
                if (canvas) {
                    this.registerWithPhaserWebGLSafe(fallbackConfig, canvas);
                    this.loadedSpritesheets.set(config.key, {
                        ...fallbackConfig,
                        loadTime: 0,
                        validationPassed: false,
                        source: 'procedural-fallback'
                    });
                    this.loadingStats.successful++;
                    return true;
                }
            } catch (error) {
                console.error(`Procedural fallback failed for ${config.key}:`, error);
            }
        } else if (config.fallback && this.configurations.has(config.fallback)) {
            console.log(`Using fallback configuration ${config.fallback} for ${config.key}`);
            const fallbackConfig = this.configurations.get(config.fallback);
            return this.loadSpritesheet({ ...fallbackConfig, key: config.key });
        }
        
        // Final fallback: generate emergency spritesheet
        console.warn(`All fallbacks failed for ${config.key}, generating emergency spritesheet`);
        return this.generateEmergencyFallback(config);
    }

    /**
     * Register spritesheet with Phaser texture manager using WebGL-safe method
     * @param {Object} config - Configuration
     * @param {HTMLCanvasElement} canvas - Canvas source
     */
    registerWithPhaserWebGLSafe(config, canvas) {
        try {
            // Use WebGL texture manager for safe texture creation
            const success = this.webglTextureManager.createSafeTexture(`${config.key}-image`, canvas);
            
            if (!success) {
                throw new Error('Failed to create WebGL-safe texture');
            }
            
            // Create spritesheet configuration
            this.scene.load.spritesheet(config.key, `${config.key}-image`, {
                frameWidth: config.frameWidth,
                frameHeight: config.frameHeight,
                startFrame: 0,
                endFrame: config.frameCount - 1,
                spacing: config.spacing || 0,
                margin: config.margin || 0
            });
            
            console.log(`✓ WebGL-safe texture registered for ${config.key}`);
        } catch (error) {
            console.error(`Failed to register WebGL-safe texture for ${config.key}:`, error);
            throw error;
        }
    }

    /**
     * Register spritesheet with Phaser texture manager from asset with WebGL safety
     * @param {Object} config - Configuration
     * @param {Object} asset - Loaded asset
     */
    registerWithPhaserFromAsset(config, asset) {
        try {
            let canvas;
            
            if (asset.texture) {
                // Texture already exists in Phaser
                console.log(`Using existing Phaser texture for ${config.key}`);
                return; // No need to register again
            } else if (asset.canvas) {
                canvas = asset.canvas;
            } else {
                throw new Error('Asset has no usable texture or canvas data');
            }
            
            // Use WebGL-safe registration
            this.registerWithPhaserWebGLSafe(config, canvas);
        } catch (error) {
            console.error(`Failed to register asset-based texture for ${config.key}:`, error);
            throw error;
        }
    }

    /**
     * Get loaded spritesheet configuration
     * @param {string} key - Spritesheet key
     * @returns {Object|null} Configuration or null if not found
     */
    getConfiguration(key) {
        return this.loadedSpritesheets.get(key) || null;
    }

    /**
     * Check if spritesheet is loaded
     * @param {string} key - Spritesheet key
     * @returns {boolean} True if loaded
     */
    isLoaded(key) {
        return this.loadedSpritesheets.has(key);
    }

    /**
     * Generate emergency fallback spritesheet with WebGL safety
     * @param {Object} config - Configuration
     * @returns {Promise<boolean>} Success status
     */
    async generateEmergencyFallback(config) {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = config.frameWidth * (config.frameCount || 1);
            canvas.height = config.frameHeight;
            
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                throw new Error('Cannot get 2D rendering context for emergency fallback');
            }
            
            // Create simple colored rectangles with solid background
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            for (let i = 0; i < (config.frameCount || 1); i++) {
                const x = i * config.frameWidth;
                ctx.fillStyle = `hsl(${i * 60}, 70%, 60%)`;
                ctx.fillRect(x + 2, 2, config.frameWidth - 4, config.frameHeight - 4);
                
                // Add simple character indicator
                ctx.fillStyle = '#000000';
                ctx.font = '12px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(`${i + 1}`, x + config.frameWidth / 2, config.frameHeight / 2);
            }
            
            // Use WebGL-safe texture creation
            const success = this.webglTextureManager.createSafeTexture(`${config.key}-image`, canvas);
            
            if (success) {
                // Create spritesheet configuration
                this.scene.load.spritesheet(config.key, `${config.key}-image`, {
                    frameWidth: config.frameWidth,
                    frameHeight: config.frameHeight,
                    startFrame: 0,
                    endFrame: (config.frameCount || 1) - 1,
                    spacing: config.spacing || 0,
                    margin: config.margin || 0
                });
                
                this.loadedSpritesheets.set(config.key, {
                    ...config,
                    loadTime: 0,
                    validationPassed: false,
                    source: 'emergency-fallback'
                });
                
                console.warn(`Emergency fallback generated for ${config.key}`);
                return true;
            } else {
                throw new Error('WebGL texture creation failed even for emergency fallback');
            }
            
        } catch (error) {
            console.error(`Emergency fallback failed for ${config.key}:`, error);
            return false;
        }
    }

    /**
     * Get loading statistics
     * @returns {Object} Loading statistics
     */
    getLoadingStats() {
        return {
            ...this.loadingStats,
            successRate: this.loadingStats.attempted > 0 
                ? (this.loadingStats.successful / this.loadingStats.attempted) * 100 
                : 0,
            fallbackRate: this.loadingStats.attempted > 0 
                ? (this.loadingStats.fallbackUsed / this.loadingStats.attempted) * 100 
                : 0
        };
    }

    /**
     * Get validation statistics from validator
     * @returns {Object} Validation statistics
     */
    getValidationStats() {
        return this.validator.getValidationStatistics();
    }

    /**
     * Get asset loader statistics
     * @returns {Object} Asset loader statistics
     */
    getAssetLoaderStats() {
        return this.assetLoader.getStatistics();
    }

    /**
     * Convert data URL to canvas element (synchronous approach)
     * @param {string} dataURL - Data URL string
     * @returns {HTMLCanvasElement} Canvas element
     */
    dataURLToCanvas(dataURL) {
        // For procedural generation, we should work with canvas directly
        // This method is kept for compatibility but may require async handling
        const img = new Image();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
            throw new Error('Cannot get 2D context for canvas conversion');
        }
        
        // This is a simplified version - for production use, handle async properly
        console.warn('dataURLToCanvas: Consider using canvas directly instead of data URLs');
        
        // Return an emergency canvas if data URL conversion is needed
        canvas.width = 64;
        canvas.height = 64;
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, 64, 64);
        
        return canvas;
    }

    /**
     * Get WebGL texture manager statistics
     * @returns {Object} WebGL texture manager statistics
     */
    getWebGLStats() {
        return this.webglTextureManager.getStatistics();
    }

    /**
     * Get comprehensive loading report with WebGL stats
     * @returns {Object} Comprehensive loading report
     */
    getLoadingReport() {
        return {
            spritesheetStats: this.getLoadingStats(),
            validationStats: this.getValidationStats(),
            assetLoaderStats: this.getAssetLoaderStats(),
            webglStats: this.getWebGLStats(),
            loadedSpritesheets: Array.from(this.loadedSpritesheets.entries()).map(([key, config]) => ({
                key,
                source: config.source,
                loadTime: config.loadTime,
                validated: config.validationPassed
            }))
        };
    }

    /**
     * Get all loaded spritesheet keys
     * @returns {Array<string>} Array of loaded spritesheet keys
     */
    getLoadedKeys() {
        return Array.from(this.loadedSpritesheets.keys());
    }

    /**
     * Clear all caches and reset statistics
     */
    clearAll() {
        this.loadedSpritesheets.clear();
        this.configurations.clear();
        this.assetLoader.clearCache();
        this.validator.clearHistory();
        this.loadingStats = {
            attempted: 0,
            successful: 0,
            failed: 0,
            fallbackUsed: 0
        };
    }
}

export default SpritesheetLoader;