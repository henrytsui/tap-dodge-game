/**
 * SpriteFrameExtractor - Processes spritesheets into individual character frames
 * Handles extraction, enhancement, and conversion of sprite assets
 */
class SpriteFrameExtractor {
    constructor() {
        this.canvas = document.createElement('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.processingQueue = [];
        this.isProcessing = false;
    }

    /**
     * Extract individual frames from a spritesheet
     * @param {HTMLImageElement|HTMLCanvasElement} spritesheet - Source spritesheet image
     * @param {SpriteAssetConfig} config - Configuration for frame extraction
     * @returns {Promise<Array>} Array of extracted frame data URLs
     */
    async extractFrames(spritesheet, config) {
        try {
            const frames = [];
            const { frameConfig } = config;
            
            // Set canvas to individual frame size
            this.canvas.width = frameConfig.width;
            this.canvas.height = frameConfig.height;
            
            // Configure context for pixel-perfect extraction
            this.ctx.imageSmoothingEnabled = false;
            this.ctx.msImageSmoothingEnabled = false;
            this.ctx.webkitImageSmoothingEnabled = false;
            
            for (let i = 0; i < frameConfig.count; i++) {
                const framePosition = config.getFramePosition(i);
                const frameData = await this.extractSingleFrame(
                    spritesheet, 
                    framePosition, 
                    frameConfig
                );
                frames.push(frameData);
            }
            
            return frames;
        } catch (error) {
            console.error('Frame extraction failed:', error);
            throw new Error(`Frame extraction failed: ${error.message}`);
        }
    }

    /**
     * Extract a single frame from the spritesheet
     * @param {HTMLImageElement|HTMLCanvasElement} spritesheet - Source image
     * @param {Object} position - Frame position {x, y}
     * @param {Object} frameConfig - Frame configuration
     * @returns {Promise<string>} Frame data URL
     */
    async extractSingleFrame(spritesheet, position, frameConfig) {
        return new Promise((resolve, reject) => {
            try {
                // Clear the canvas
                this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
                
                // Extract the frame
                this.ctx.drawImage(
                    spritesheet,
                    position.x, position.y, frameConfig.width, frameConfig.height,
                    0, 0, frameConfig.width, frameConfig.height
                );
                
                // Convert to data URL
                const dataUrl = this.canvas.toDataURL('image/png');
                resolve(dataUrl);
            } catch (error) {
                reject(error);
            }
        });
    }

    /**
     * Process and enhance extracted frames
     * @param {Array} frames - Array of frame data URLs
     * @param {Object} options - Processing options
     * @returns {Promise<Array>} Array of enhanced frame data
     */
    async processFrames(frames, options = {}) {
        const {
            targetSize = 64,
            enhanceQuality = true,
            normalizeSize = true,
            addEffects = false
        } = options;

        const processedFrames = [];
        
        for (let i = 0; i < frames.length; i++) {
            const processedFrame = await this.processSingleFrame(
                frames[i], 
                targetSize, 
                enhanceQuality, 
                normalizeSize,
                addEffects
            );
            processedFrames.push(processedFrame);
        }
        
        return processedFrames;
    }

    /**
     * Process a single frame with enhancements
     * @param {string} frameDataUrl - Frame data URL
     * @param {number} targetSize - Target size for the frame
     * @param {boolean} enhanceQuality - Whether to apply quality enhancements
     * @param {boolean} normalizeSize - Whether to normalize frame size
     * @param {boolean} addEffects - Whether to add visual effects
     * @returns {Promise<Object>} Processed frame data
     */
    async processSingleFrame(frameDataUrl, targetSize, enhanceQuality, normalizeSize, addEffects) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            
            img.onload = () => {
                try {
                    // Create processing canvas
                    const processCanvas = document.createElement('canvas');
                    const processCtx = processCanvas.getContext('2d');
                    
                    // Set target dimensions
                    const dimensions = normalizeSize ? 
                        this.calculateNormalizedDimensions(img, targetSize) :
                        { width: img.width, height: img.height };
                    
                    processCanvas.width = dimensions.width;
                    processCanvas.height = dimensions.height;
                    
                    // Configure for quality
                    if (enhanceQuality) {
                        this.configureHighQualityContext(processCtx);
                    } else {
                        this.configurePixelPerfectContext(processCtx);
                    }
                    
                    // Draw the image
                    const drawDimensions = this.calculateDrawDimensions(img, dimensions);
                    processCtx.drawImage(
                        img,
                        drawDimensions.x, drawDimensions.y,
                        drawDimensions.width, drawDimensions.height
                    );
                    
                    // Apply enhancements
                    if (enhanceQuality) {
                        this.applyQualityEnhancements(processCtx, dimensions);
                    }
                    
                    // Apply effects
                    if (addEffects) {
                        this.applyVisualEffects(processCtx, dimensions);
                    }
                    
                    const processedDataUrl = processCanvas.toDataURL('image/png');
                    
                    resolve({
                        dataUrl: processedDataUrl,
                        width: dimensions.width,
                        height: dimensions.height,
                        originalWidth: img.width,
                        originalHeight: img.height
                    });
                } catch (error) {
                    reject(error);
                }
            };
            
            img.onerror = () => reject(new Error('Failed to load frame image'));
            img.src = frameDataUrl;
        });
    }

    /**
     * Calculate normalized dimensions maintaining aspect ratio
     * @param {HTMLImageElement} img - Source image
     * @param {number} targetSize - Target size
     * @returns {Object} Normalized dimensions
     */
    calculateNormalizedDimensions(img, targetSize) {
        const aspectRatio = img.width / img.height;
        
        if (aspectRatio > 1) {
            // Wider than tall
            return {
                width: targetSize,
                height: Math.round(targetSize / aspectRatio)
            };
        } else {
            // Taller than wide or square
            return {
                width: Math.round(targetSize * aspectRatio),
                height: targetSize
            };
        }
    }

    /**
     * Calculate draw dimensions for centering
     * @param {HTMLImageElement} img - Source image
     * @param {Object} canvasDimensions - Canvas dimensions
     * @returns {Object} Draw dimensions and position
     */
    calculateDrawDimensions(img, canvasDimensions) {
        const scaleX = canvasDimensions.width / img.width;
        const scaleY = canvasDimensions.height / img.height;
        const scale = Math.min(scaleX, scaleY);
        
        const scaledWidth = img.width * scale;
        const scaledHeight = img.height * scale;
        
        return {
            x: (canvasDimensions.width - scaledWidth) / 2,
            y: (canvasDimensions.height - scaledHeight) / 2,
            width: scaledWidth,
            height: scaledHeight
        };
    }

    /**
     * Configure context for high-quality rendering
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    configureHighQualityContext(ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (ctx.mozImageSmoothingEnabled !== undefined) {
            ctx.mozImageSmoothingEnabled = true;
        }
        if (ctx.webkitImageSmoothingEnabled !== undefined) {
            ctx.webkitImageSmoothingEnabled = true;
        }
        if (ctx.msImageSmoothingEnabled !== undefined) {
            ctx.msImageSmoothingEnabled = true;
        }
    }

    /**
     * Configure context for pixel-perfect rendering
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    configurePixelPerfectContext(ctx) {
        ctx.imageSmoothingEnabled = false;
        if (ctx.mozImageSmoothingEnabled !== undefined) {
            ctx.mozImageSmoothingEnabled = false;
        }
        if (ctx.webkitImageSmoothingEnabled !== undefined) {
            ctx.webkitImageSmoothingEnabled = false;
        }
        if (ctx.msImageSmoothingEnabled !== undefined) {
            ctx.msImageSmoothingEnabled = false;
        }
    }

    /**
     * Apply quality enhancement filters
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} dimensions - Canvas dimensions
     */
    applyQualityEnhancements(ctx, dimensions) {
        const imageData = ctx.getImageData(0, 0, dimensions.width, dimensions.height);
        const data = imageData.data;
        
        // Apply contrast enhancement
        this.enhanceContrast(data, 1.1);
        
        // Apply sharpening
        this.applySharpeningFilter(data, dimensions.width, dimensions.height);
        
        ctx.putImageData(imageData, 0, 0);
    }

    /**
     * Apply visual effects to the frame
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {Object} dimensions - Canvas dimensions
     */
    applyVisualEffects(ctx, dimensions) {
        // Add subtle glow effect
        ctx.shadowBlur = 2;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.3)';
        
        // Re-draw the image with glow
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        tempCanvas.width = dimensions.width;
        tempCanvas.height = dimensions.height;
        
        tempCtx.drawImage(ctx.canvas, 0, 0);
        ctx.clearRect(0, 0, dimensions.width, dimensions.height);
        ctx.drawImage(tempCanvas, 0, 0);
        
        // Reset shadow
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';
    }

    /**
     * Enhance contrast of image data
     * @param {Uint8ClampedArray} data - Image data
     * @param {number} factor - Contrast factor
     */
    enhanceContrast(data, factor) {
        for (let i = 0; i < data.length; i += 4) {
            // Skip alpha channel
            if (data[i + 3] === 0) continue;
            
            // Enhance RGB channels
            data[i] = Math.min(255, Math.max(0, (data[i] - 128) * factor + 128));     // Red
            data[i + 1] = Math.min(255, Math.max(0, (data[i + 1] - 128) * factor + 128)); // Green
            data[i + 2] = Math.min(255, Math.max(0, (data[i + 2] - 128) * factor + 128)); // Blue
        }
    }

    /**
     * Apply simple sharpening filter
     * @param {Uint8ClampedArray} data - Image data
     * @param {number} width - Image width
     * @param {number} height - Image height
     */
    applySharpeningFilter(data, width, height) {
        // Simple unsharp mask simulation
        const factor = 0.1;
        const originalData = new Uint8ClampedArray(data);
        
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                for (let c = 0; c < 3; c++) { // RGB channels only
                    const idx = (y * width + x) * 4 + c;
                    
                    // Calculate laplacian
                    const center = originalData[idx];
                    const neighbors = 
                        originalData[((y - 1) * width + x) * 4 + c] +
                        originalData[((y + 1) * width + x) * 4 + c] +
                        originalData[(y * width + (x - 1)) * 4 + c] +
                        originalData[(y * width + (x + 1)) * 4 + c];
                    
                    const sharpened = center + factor * (4 * center - neighbors);
                    data[idx] = Math.min(255, Math.max(0, sharpened));
                }
            }
        }
    }

    /**
     * Create a sprite atlas from multiple frames
     * @param {Array} frames - Array of processed frame data
     * @param {Object} options - Atlas options
     * @returns {Promise<Object>} Atlas data with positions
     */
    async createSpriteAtlas(frames, options = {}) {
        const {
            frameSize = 64,
            framesPerRow = Math.ceil(Math.sqrt(frames.length)),
            padding = 2
        } = options;

        const rows = Math.ceil(frames.length / framesPerRow);
        const atlasWidth = framesPerRow * (frameSize + padding) - padding;
        const atlasHeight = rows * (frameSize + padding) - padding;
        
        const atlasCanvas = document.createElement('canvas');
        const atlasCtx = atlasCanvas.getContext('2d');
        
        atlasCanvas.width = atlasWidth;
        atlasCanvas.height = atlasHeight;
        
        // Configure for pixel-perfect rendering
        this.configurePixelPerfectContext(atlasCtx);
        
        const framePositions = [];
        
        for (let i = 0; i < frames.length; i++) {
            const row = Math.floor(i / framesPerRow);
            const col = i % framesPerRow;
            
            const x = col * (frameSize + padding);
            const y = row * (frameSize + padding);
            
            // Load frame image
            const frameImg = new Image();
            await new Promise((resolve, reject) => {
                frameImg.onload = resolve;
                frameImg.onerror = reject;
                frameImg.src = frames[i].dataUrl;
            });
            
            // Draw frame to atlas
            atlasCtx.drawImage(frameImg, x, y, frameSize, frameSize);
            
            framePositions.push({ x, y, width: frameSize, height: frameSize });
        }
        
        return {
            atlasDataUrl: atlasCanvas.toDataURL('image/png'),
            framePositions,
            atlasWidth,
            atlasHeight,
            frameCount: frames.length
        };
    }

    /**
     * Validate extracted frames
     * @param {Array} frames - Array of frame data
     * @param {SpriteAssetConfig} config - Configuration
     * @returns {Object} Validation result
     */
    validateFrames(frames, config) {
        const errors = [];
        const warnings = [];

        // Check frame count
        if (frames.length !== config.frameConfig.count) {
            errors.push(`Frame count mismatch: expected ${config.frameConfig.count}, got ${frames.length}`);
        }

        // Validate each frame
        frames.forEach((frame, index) => {
            if (!frame.dataUrl || !frame.dataUrl.startsWith('data:image/')) {
                errors.push(`Invalid frame data at index ${index}`);
            }
            
            if (frame.width <= 0 || frame.height <= 0) {
                errors.push(`Invalid frame dimensions at index ${index}`);
            }
            
            // Check for mostly transparent frames
            if (this.isFrameMostlyTransparent(frame.dataUrl)) {
                warnings.push(`Frame ${index} appears to be mostly transparent`);
            }
        });

        return {
            valid: errors.length === 0,
            errors,
            warnings,
            frameCount: frames.length
        };
    }

    /**
     * Check if a frame is mostly transparent
     * @param {string} dataUrl - Frame data URL
     * @returns {boolean} True if mostly transparent
     */
    isFrameMostlyTransparent(dataUrl) {
        // This is a simplified check - in practice, you'd analyze the image data
        return false; // Placeholder implementation
    }

    /**
     * Clean up resources
     */
    dispose() {
        if (this.canvas) {
            this.canvas.width = 1;
            this.canvas.height = 1;
            this.ctx = null;
        }
        this.processingQueue = [];
    }
}

export default SpriteFrameExtractor;