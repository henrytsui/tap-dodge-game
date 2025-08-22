/**
 * WebGLTextureManager - Handles WebGL-compatible texture creation with validation and sanitization
 * 
 * This manager ensures that all canvas data passed to Phaser's texture system
 * meets WebGL's strict requirements, preventing texImage2D errors
 */

class WebGLTextureManager {
    constructor(scene) {
        this.scene = scene;
        this.config = {
            validation: {
                enabled: true,
                strictMode: false,
                powerOfTwoPreferred: true,
                maxTextureSize: 2048,
                minTextureSize: 1
            },
            fallback: {
                enableCanvasRenderer: true,
                simplifiedTextures: true,
                emergencyMode: true
            },
            debugging: {
                logValidationFailures: true,
                trackPerformance: true,
                saveFailedCanvases: false
            }
        };
        
        this.stats = {
            validationAttempts: 0,
            validationPassed: 0,
            validationFailed: 0,
            sanitizationAttempts: 0,
            sanitizationSuccess: 0,
            texturesCreated: 0,
            webglErrors: 0
        };
        
        this.compatibilityReport = null;
        this.initializeCompatibilityCheck();
    }

    /**
     * Initialize WebGL compatibility checking
     */
    initializeCompatibilityCheck() {
        try {
            // Test WebGL support
            const canvas = document.createElement('canvas');
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            
            this.compatibilityReport = {
                webglSupported: !!gl,
                maxTextureSize: gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 0,
                maxRenderbufferSize: gl ? gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) : 0,
                renderer: gl ? gl.getParameter(gl.RENDERER) : 'unknown',
                version: gl ? gl.getParameter(gl.VERSION) : 'unknown',
                extensions: gl ? gl.getSupportedExtensions() : []
            };
            
            // Update config based on capabilities
            if (this.compatibilityReport.maxTextureSize > 0) {
                this.config.validation.maxTextureSize = Math.min(
                    this.config.validation.maxTextureSize,
                    this.compatibilityReport.maxTextureSize
                );
            }
            
            console.log('WebGL Compatibility Report:', this.compatibilityReport);
            
        } catch (error) {
            console.warn('WebGL compatibility check failed:', error);
            this.compatibilityReport = {
                webglSupported: false,
                error: error.message
            };
        }
    }

    /**
     * Validate canvas for WebGL compatibility
     * @param {HTMLCanvasElement} canvas - Canvas to validate
     * @returns {Object} Validation result
     */
    validateCanvas(canvas) {
        this.stats.validationAttempts++;
        
        const validationResult = {
            valid: true,
            errors: [],
            warnings: []
        };

        try {
            // Check if canvas exists and is valid
            if (!canvas) {
                validationResult.valid = false;
                validationResult.errors.push('Canvas is null or undefined');
                return validationResult;
            }

            if (!(canvas instanceof HTMLCanvasElement)) {
                validationResult.valid = false;
                validationResult.errors.push('Object is not a valid HTMLCanvasElement');
                return validationResult;
            }

            // Check canvas dimensions
            const dimensionCheck = this.validateDimensions(canvas.width, canvas.height);
            if (!dimensionCheck.valid) {
                validationResult.valid = false;
                validationResult.errors.push(...dimensionCheck.errors);
            }
            validationResult.warnings.push(...dimensionCheck.warnings);

            // Check canvas context
            const contextCheck = this.validateContext(canvas);
            if (!contextCheck.valid) {
                validationResult.valid = false;
                validationResult.errors.push(...contextCheck.errors);
            }

            // Check image data
            const imageDataCheck = this.validateImageData(canvas);
            if (!imageDataCheck.valid) {
                validationResult.valid = false;
                validationResult.errors.push(...imageDataCheck.errors);
            }

            if (validationResult.valid) {
                this.stats.validationPassed++;
            } else {
                this.stats.validationFailed++;
                if (this.config.debugging.logValidationFailures) {
                    console.warn('Canvas validation failed:', validationResult.errors);
                }
            }

        } catch (error) {
            validationResult.valid = false;
            validationResult.errors.push(`Validation error: ${error.message}`);
            this.stats.validationFailed++;
        }

        return validationResult;
    }

    /**
     * Validate canvas dimensions
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     * @returns {Object} Validation result
     */
    validateDimensions(width, height) {
        const result = {
            valid: true,
            errors: [],
            warnings: []
        };

        // Check for invalid dimensions
        if (!Number.isInteger(width) || !Number.isInteger(height)) {
            result.valid = false;
            result.errors.push('Dimensions must be integers');
        }

        if (width <= 0 || height <= 0) {
            result.valid = false;
            result.errors.push('Dimensions must be positive');
        }

        if (width > this.config.validation.maxTextureSize || height > this.config.validation.maxTextureSize) {
            result.valid = false;
            result.errors.push(`Dimensions exceed maximum texture size: ${this.config.validation.maxTextureSize}`);
        }

        // Check for power-of-2 (warning only)
        if (this.config.validation.powerOfTwoPreferred) {
            if (!this.isPowerOfTwo(width) || !this.isPowerOfTwo(height)) {
                result.warnings.push('Non-power-of-2 dimensions may cause performance issues');
            }
        }

        return result;
    }

    /**
     * Validate canvas context
     * @param {HTMLCanvasElement} canvas - Canvas to validate
     * @returns {Object} Validation result
     */
    validateContext(canvas) {
        const result = {
            valid: true,
            errors: []
        };

        try {
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                result.valid = false;
                result.errors.push('Cannot get 2D rendering context');
                return result;
            }

            // Check if context is in a valid state
            if (ctx.canvas !== canvas) {
                result.valid = false;
                result.errors.push('Context canvas reference mismatch');
            }

        } catch (error) {
            result.valid = false;
            result.errors.push(`Context validation error: ${error.message}`);
        }

        return result;
    }

    /**
     * Validate canvas image data
     * @param {HTMLCanvasElement} canvas - Canvas to validate
     * @returns {Object} Validation result
     */
    validateImageData(canvas) {
        const result = {
            valid: true,
            errors: []
        };

        try {
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                result.valid = false;
                result.errors.push('Cannot get context for image data validation');
                return result;
            }

            // Try to get image data (this will fail if the canvas is tainted)
            const imageData = ctx.getImageData(0, 0, Math.min(canvas.width, 1), Math.min(canvas.height, 1));
            
            if (!imageData || !imageData.data) {
                result.valid = false;
                result.errors.push('Cannot retrieve valid image data');
            }

            // Check if image data has the expected format (RGBA)
            if (imageData && imageData.data && imageData.data.length !== 4) {
                result.valid = false;
                result.errors.push('Image data format is not RGBA');
            }

        } catch (error) {
            result.valid = false;
            result.errors.push(`Image data validation error: ${error.message}`);
        }

        return result;
    }

    /**
     * Sanitize canvas to make it WebGL-compatible
     * @param {HTMLCanvasElement} canvas - Canvas to sanitize
     * @returns {HTMLCanvasElement} Sanitized canvas
     */
    sanitizeCanvas(canvas) {
        this.stats.sanitizationAttempts++;

        try {
            const validation = this.validateCanvas(canvas);
            
            if (validation.valid) {
                this.stats.sanitizationSuccess++;
                return canvas; // Already valid
            }

            console.log('Sanitizing canvas due to validation errors:', validation.errors);

            // Create a new sanitized canvas
            const sanitizedCanvas = this.createSanitizedCanvas(canvas);
            
            // Validate the sanitized canvas
            const sanitizedValidation = this.validateCanvas(sanitizedCanvas);
            
            if (sanitizedValidation.valid) {
                this.stats.sanitizationSuccess++;
                return sanitizedCanvas;
            } else {
                console.warn('Canvas sanitization failed, using emergency fallback');
                return this.createEmergencyCanvas(64, 64);
            }

        } catch (error) {
            console.error('Canvas sanitization error:', error);
            return this.createEmergencyCanvas(64, 64);
        }
    }

    /**
     * Create a sanitized version of the canvas
     * @param {HTMLCanvasElement} originalCanvas - Original canvas
     * @returns {HTMLCanvasElement} Sanitized canvas
     */
    createSanitizedCanvas(originalCanvas) {
        // Determine safe dimensions
        let width = originalCanvas.width;
        let height = originalCanvas.height;

        // Fix dimensions if they're invalid
        if (width <= 0 || !Number.isInteger(width)) {
            width = 64;
        }
        if (height <= 0 || !Number.isInteger(height)) {
            height = 64;
        }

        // Clamp to maximum texture size
        width = Math.min(width, this.config.validation.maxTextureSize);
        height = Math.min(height, this.config.validation.maxTextureSize);

        // Prefer power-of-2 dimensions if enabled
        if (this.config.validation.powerOfTwoPreferred) {
            width = this.nearestPowerOfTwo(width);
            height = this.nearestPowerOfTwo(height);
        }

        // Create new canvas with safe dimensions
        const sanitizedCanvas = document.createElement('canvas');
        sanitizedCanvas.width = width;
        sanitizedCanvas.height = height;

        const ctx = sanitizedCanvas.getContext('2d');
        if (!ctx) {
            throw new Error('Cannot get 2D context for sanitized canvas');
        }

        // Clear the canvas with a solid background
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);

        try {
            // Try to copy the original image data
            if (originalCanvas.width > 0 && originalCanvas.height > 0) {
                ctx.drawImage(originalCanvas, 0, 0, width, height);
            }
        } catch (error) {
            console.warn('Could not copy original canvas data, using solid fill:', error);
            // Fallback to solid color pattern
            ctx.fillStyle = '#666666';
            ctx.fillRect(0, 0, width, height);
        }

        return sanitizedCanvas;
    }

    /**
     * Create emergency fallback canvas
     * @param {number} width - Canvas width
     * @param {number} height - Canvas height
     * @returns {HTMLCanvasElement} Emergency canvas
     */
    createEmergencyCanvas(width = 64, height = 64) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
            // Create a simple pattern
            ctx.fillStyle = '#808080';
            ctx.fillRect(0, 0, width, height);
            
            // Add a simple pattern to make it distinguishable
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(width / 4, height / 4, width / 2, height / 2);
            
            ctx.fillStyle = '#000000';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('FALLBACK', width / 2, height / 2);
        }

        return canvas;
    }

    /**
     * Create WebGL-safe texture in Phaser
     * @param {string} key - Texture key
     * @param {HTMLCanvasElement} canvas - Canvas source
     * @returns {boolean} Success status
     */
    createSafeTexture(key, canvas) {
        try {
            // Validate and sanitize the canvas
            const safeCanvas = this.sanitizeCanvas(canvas);
            
            // Create texture using the safe canvas
            this.scene.textures.addCanvas(key, safeCanvas);
            
            this.stats.texturesCreated++;
            return true;

        } catch (error) {
            this.stats.webglErrors++;
            console.error(`Failed to create safe texture for ${key}:`, error);
            
            // Try emergency fallback
            try {
                const emergencyCanvas = this.createEmergencyCanvas();
                this.scene.textures.addCanvas(key, emergencyCanvas);
                console.warn(`Used emergency fallback texture for ${key}`);
                return true;
            } catch (emergencyError) {
                console.error(`Emergency fallback also failed for ${key}:`, emergencyError);
                return false;
            }
        }
    }

    /**
     * Handle WebGL errors with fallback strategies
     * @param {Error} error - WebGL error
     * @param {HTMLCanvasElement} canvas - Problematic canvas
     * @param {string} key - Texture key
     * @returns {boolean} Recovery success
     */
    handleWebGLError(error, canvas, key) {
        this.stats.webglErrors++;
        console.warn(`WebGL error for ${key}:`, error.message);

        try {
            // Try with sanitized canvas
            const sanitizedCanvas = this.sanitizeCanvas(canvas);
            
            // Force canvas renderer if WebGL continues to fail
            if (this.config.fallback.enableCanvasRenderer) {
                // This would typically involve switching Phaser to canvas mode
                // For now, we'll use the emergency canvas approach
                const emergencyCanvas = this.createEmergencyCanvas();
                this.scene.textures.addCanvas(key, emergencyCanvas);
                return true;
            }

            return false;
        } catch (recoveryError) {
            console.error(`WebGL error recovery failed for ${key}:`, recoveryError);
            return false;
        }
    }

    /**
     * Check if a number is a power of 2
     * @param {number} value - Value to check
     * @returns {boolean} True if power of 2
     */
    isPowerOfTwo(value) {
        return value > 0 && (value & (value - 1)) === 0;
    }

    /**
     * Get the nearest power of 2 value
     * @param {number} value - Input value
     * @returns {number} Nearest power of 2
     */
    nearestPowerOfTwo(value) {
        return Math.pow(2, Math.round(Math.log2(value)));
    }

    /**
     * Get compatibility report
     * @returns {Object} Compatibility report
     */
    getCompatibilityReport() {
        return this.compatibilityReport;
    }

    /**
     * Get performance statistics
     * @returns {Object} Performance statistics
     */
    getStatistics() {
        return {
            ...this.stats,
            validationSuccessRate: this.stats.validationAttempts > 0 
                ? (this.stats.validationPassed / this.stats.validationAttempts) * 100 
                : 0,
            sanitizationSuccessRate: this.stats.sanitizationAttempts > 0 
                ? (this.stats.sanitizationSuccess / this.stats.sanitizationAttempts) * 100 
                : 0
        };
    }

    /**
     * Update configuration
     * @param {Object} newConfig - New configuration options
     */
    updateConfig(newConfig) {
        this.config = {
            ...this.config,
            ...newConfig,
            validation: { ...this.config.validation, ...newConfig.validation },
            fallback: { ...this.config.fallback, ...newConfig.fallback },
            debugging: { ...this.config.debugging, ...newConfig.debugging }
        };
    }

    /**
     * Reset statistics
     */
    resetStats() {
        this.stats = {
            validationAttempts: 0,
            validationPassed: 0,
            validationFailed: 0,
            sanitizationAttempts: 0,
            sanitizationSuccess: 0,
            texturesCreated: 0,
            webglErrors: 0
        };
    }
}

export default WebGLTextureManager;