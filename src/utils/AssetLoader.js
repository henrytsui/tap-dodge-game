/**
 * AssetLoader - Enhanced sprite asset loading with validation and fallback
 * Handles external sprite files with comprehensive error handling and validation
 */

class AssetLoader {
    constructor(scene) {
        this.scene = scene;
        this.loadedAssets = new Map();
        this.failedAssets = new Set();
        this.validationEnabled = true;
        this.retryAttempts = 3;
        this.loadTimeout = 10000; // 10 seconds
    }

    /**
     * Load sprite asset with validation and fallback
     * @param {Object} config - Asset configuration
     * @returns {Promise<Object>} Asset loading result
     */
    async loadSpriteAsset(config) {
        const assetKey = config.key || config.path;
        
        // Check if already loaded
        if (this.loadedAssets.has(assetKey)) {
            return this.loadedAssets.get(assetKey);
        }

        // Check if previously failed
        if (this.failedAssets.has(assetKey)) {
            console.warn(`Asset ${assetKey} previously failed, attempting fallback`);
            return this.loadFallback(config);
        }

        try {
            const result = await this.attemptAssetLoad(config);
            this.loadedAssets.set(assetKey, result);
            return result;
        } catch (error) {
            console.error(`Failed to load asset ${assetKey}:`, error);
            this.failedAssets.add(assetKey);
            return this.loadFallback(config);
        }
    }

    /**
     * Attempt to load asset with retries
     * @param {Object} config - Asset configuration
     * @returns {Promise<Object>} Loading result
     */
    async attemptAssetLoad(config) {
        for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
            try {
                // Validate configuration
                this.validateAssetConfig(config);

                // Check file existence and accessibility
                await this.validateAssetAvailability(config);

                // Load the asset
                const loadResult = await this.performAssetLoad(config);

                // Validate loaded asset
                if (this.validationEnabled) {
                    await this.validateLoadedAsset(loadResult, config);
                }

                console.log(`✓ Successfully loaded asset: ${config.key}`);
                return {
                    success: true,
                    asset: loadResult,
                    config: config,
                    loadTime: performance.now(),
                    source: 'external'
                };

            } catch (error) {
                console.warn(`Attempt ${attempt}/${this.retryAttempts} failed for ${config.key}:`, error.message);
                
                if (attempt === this.retryAttempts) {
                    throw error;
                }
                
                // Wait before retry
                await this.delay(1000 * attempt);
            }
        }
    }

    /**
     * Validate asset configuration
     * @param {Object} config - Asset configuration to validate
     */
    validateAssetConfig(config) {
        const required = ['key', 'path', 'frameWidth', 'frameHeight'];
        
        for (const field of required) {
            if (!config[field]) {
                throw new Error(`Missing required config field: ${field}`);
            }
        }

        if (config.frameWidth <= 0 || config.frameHeight <= 0) {
            throw new Error('Frame dimensions must be positive numbers');
        }

        if (!config.path.match(/\.(png|jpg|jpeg|svg|webp)$/i)) {
            throw new Error('Unsupported file format. Use PNG, JPG, SVG, or WebP');
        }
    }

    /**
     * Check if asset file is available
     * @param {Object} config - Asset configuration
     * @returns {Promise<boolean>} True if available
     */
    async validateAssetAvailability(config) {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error(`Asset availability check timeout: ${config.path}`));
            }, this.loadTimeout);

            // For SVG files, try to load directly
            if (config.path.endsWith('.svg')) {
                fetch(config.path)
                    .then(response => {
                        clearTimeout(timeout);
                        if (response.ok) {
                            resolve(true);
                        } else {
                            reject(new Error(`Asset not accessible: ${response.status}`));
                        }
                    })
                    .catch(error => {
                        clearTimeout(timeout);
                        reject(error);
                    });
            } else {
                // For raster images, create a test image
                const testImg = new Image();
                testImg.onload = () => {
                    clearTimeout(timeout);
                    resolve(true);
                };
                testImg.onerror = () => {
                    clearTimeout(timeout);
                    reject(new Error(`Asset not accessible: ${config.path}`));
                };
                testImg.src = config.path;
            }
        });
    }

    /**
     * Perform the actual asset loading
     * @param {Object} config - Asset configuration
     * @returns {Promise<Object>} Loaded asset data
     */
    async performAssetLoad(config) {
        if (config.path.endsWith('.svg')) {
            return this.loadSVGAsset(config);
        } else {
            return this.loadRasterAsset(config);
        }
    }

    /**
     * Load SVG asset and convert to texture
     * @param {Object} config - Asset configuration
     * @returns {Promise<Object>} Loaded SVG asset
     */
    async loadSVGAsset(config) {
        const response = await fetch(config.path);
        const svgText = await response.text();
        
        // Create canvas from SVG
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const img = new Image();
        
        return new Promise((resolve, reject) => {
            img.onload = () => {
                canvas.width = img.naturalWidth || config.frameCount * config.frameWidth;
                canvas.height = img.naturalHeight || config.frameHeight;
                ctx.drawImage(img, 0, 0);
                
                // Create Phaser texture from canvas
                const texture = this.scene.textures.addCanvas(config.key, canvas);
                
                resolve({
                    texture: texture,
                    canvas: canvas,
                    dimensions: {
                        width: canvas.width,
                        height: canvas.height
                    },
                    format: 'svg-converted'
                });
            };
            
            img.onerror = () => reject(new Error('Failed to load SVG image'));
            img.src = 'data:image/svg+xml;base64,' + btoa(svgText);
        });
    }

    /**
     * Load raster image asset
     * @param {Object} config - Asset configuration
     * @returns {Promise<Object>} Loaded raster asset
     */
    async loadRasterAsset(config) {
        return new Promise((resolve, reject) => {
            this.scene.load.image(config.key, config.path);
            
            this.scene.load.once('complete', () => {
                const texture = this.scene.textures.get(config.key);
                resolve({
                    texture: texture,
                    dimensions: {
                        width: texture.source[0].width,
                        height: texture.source[0].height
                    },
                    format: 'raster'
                });
            });

            this.scene.load.once('loaderror', (file) => {
                reject(new Error(`Failed to load raster image: ${file.src}`));
            });

            this.scene.load.start();
        });
    }

    /**
     * Validate loaded asset meets requirements
     * @param {Object} loadResult - Result from asset loading
     * @param {Object} config - Original configuration
     */
    async validateLoadedAsset(loadResult, config) {
        const { dimensions } = loadResult;

        // Check minimum dimensions
        if (dimensions.width < config.frameWidth) {
            throw new Error(`Asset width ${dimensions.width} is smaller than required ${config.frameWidth}`);
        }

        if (dimensions.height < config.frameHeight) {
            throw new Error(`Asset height ${dimensions.height} is smaller than required ${config.frameHeight}`);
        }

        // Validate frame count if specified
        if (config.frameCount) {
            const expectedWidth = config.frameCount * config.frameWidth;
            const expectedHeight = config.frameHeight;
            
            const widthMatches = Math.abs(dimensions.width - expectedWidth) <= config.frameWidth;
            const heightMatches = Math.abs(dimensions.height - expectedHeight) <= config.frameHeight;
            
            if (!widthMatches && !heightMatches) {
                console.warn(`Asset dimensions ${dimensions.width}x${dimensions.height} don't match expected ${expectedWidth}x${expectedHeight}`);
            }
        }
    }

    /**
     * Load fallback asset when primary fails
     * @param {Object} config - Original asset configuration
     * @returns {Promise<Object>} Fallback loading result
     */
    async loadFallback(config) {
        console.log(`Loading fallback for ${config.key}`);

        if (config.fallback && config.fallback !== 'procedural') {
            // Try alternative asset
            try {
                const fallbackConfig = { ...config, key: config.fallback };
                return await this.loadSpriteAsset(fallbackConfig);
            } catch (error) {
                console.warn(`Fallback asset also failed: ${error.message}`);
            }
        }

        // Use procedural generation as final fallback
        return this.generateProceduralFallback(config);
    }

    /**
     * Generate procedural fallback asset
     * @param {Object} config - Asset configuration
     * @returns {Object} Procedural asset result
     */
    generateProceduralFallback(config) {
        console.log(`Generating procedural fallback for ${config.key}`);

        // Create simple colored rectangles as fallback
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        const totalWidth = (config.frameCount || 1) * config.frameWidth;
        canvas.width = totalWidth;
        canvas.height = config.frameHeight;

        // Fill with different colors for each frame
        const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'];
        
        for (let i = 0; i < (config.frameCount || 1); i++) {
            const x = i * config.frameWidth;
            const color = colors[i % colors.length];
            
            ctx.fillStyle = color;
            ctx.fillRect(x, 0, config.frameWidth, config.frameHeight);
            
            // Add simple character shape
            ctx.fillStyle = '#FFFFFF';
            const centerX = x + config.frameWidth / 2;
            const centerY = config.frameHeight / 2;
            
            // Head
            ctx.beginPath();
            ctx.arc(centerX, centerY - 8, 6, 0, Math.PI * 2);
            ctx.fill();
            
            // Body
            ctx.fillRect(centerX - 4, centerY - 2, 8, 12);
            
            // Simple face
            ctx.fillStyle = '#000000';
            ctx.fillRect(centerX - 2, centerY - 10, 1, 1);
            ctx.fillRect(centerX + 1, centerY - 10, 1, 1);
        }

        const texture = this.scene.textures.addCanvas(config.key, canvas);

        return {
            success: true,
            asset: {
                texture: texture,
                canvas: canvas,
                dimensions: {
                    width: canvas.width,
                    height: canvas.height
                },
                format: 'procedural-fallback'
            },
            config: config,
            loadTime: performance.now(),
            source: 'procedural-fallback'
        };
    }

    /**
     * Utility delay function
     * @param {number} ms - Milliseconds to wait
     * @returns {Promise} Delay promise
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Get loading statistics
     * @returns {Object} Loading statistics
     */
    getStatistics() {
        return {
            loadedAssets: this.loadedAssets.size,
            failedAssets: this.failedAssets.size,
            successRate: this.loadedAssets.size / (this.loadedAssets.size + this.failedAssets.size) || 0,
            assets: Array.from(this.loadedAssets.keys())
        };
    }

    /**
     * Clear cached assets
     */
    clearCache() {
        this.loadedAssets.clear();
        this.failedAssets.clear();
    }
}

export default AssetLoader;