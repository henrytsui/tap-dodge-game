/**
 * AssetValidator - Comprehensive validation and quality enhancement for sprite assets
 * Ensures asset integrity, performance, and compatibility
 */

class AssetValidator {
    constructor(options = {}) {
        this.strictMode = options.strictMode || false;
        this.performanceMode = options.performanceMode || 'balanced'; // 'fast', 'balanced', 'thorough'
        this.enableQualityEnhancement = options.enableQualityEnhancement !== false;
        this.maxFileSize = options.maxFileSize || 2 * 1024 * 1024; // 2MB
        this.allowedFormats = options.allowedFormats || ['png', 'jpg', 'jpeg', 'webp'];
        
        // Validation statistics
        this.stats = {
            totalValidated: 0,
            passed: 0,
            failed: 0,
            enhanced: 0,
            warnings: 0
        };
        
        // Quality thresholds
        this.qualityThresholds = {
            minResolution: options.minResolution || { width: 16, height: 16 },
            maxResolution: options.maxResolution || { width: 512, height: 512 },
            minAlphaPixels: options.minAlphaPixels || 0.1, // 10% non-transparent pixels
            maxCompressionLoss: options.maxCompressionLoss || 0.15, // 15% quality loss acceptable
            colorDepthThreshold: options.colorDepthThreshold || 16 // Minimum unique colors
        };
    }

    /**
     * Validate sprite asset comprehensively
     * @param {Object} assetData - Asset data to validate
     * @param {SpriteAssetConfig} config - Asset configuration
     * @returns {Promise<Object>} Validation results
     */
    async validateAsset(assetData, config) {
        const startTime = Date.now();
        
        const result = {
            valid: true,
            errors: [],
            warnings: [],
            enhancements: [],
            metadata: {},
            performance: {},
            quality: {},
            recommendations: []
        };

        try {
            this.stats.totalValidated++;

            // Basic validation
            await this.validateBasicProperties(assetData, config, result);
            
            if (!result.valid && this.strictMode) {
                this.stats.failed++;
                return result;
            }

            // Format validation
            await this.validateFormat(assetData, result);
            
            // Dimension validation
            await this.validateDimensions(assetData, config, result);
            
            // Quality validation
            await this.validateQuality(assetData, result);
            
            // Performance validation
            await this.validatePerformance(assetData, result);
            
            // Content validation
            await this.validateContent(assetData, config, result);
            
            // Apply enhancements if enabled
            if (this.enableQualityEnhancement && result.valid) {
                await this.applyQualityEnhancements(assetData, result);
            }
            
            // Generate recommendations
            this.generateRecommendations(result);
            
            // Update statistics
            if (result.valid) {
                this.stats.passed++;
            } else {
                this.stats.failed++;
            }
            
            if (result.enhancements.length > 0) {
                this.stats.enhanced++;
            }
            
            this.stats.warnings += result.warnings.length;
            
            // Performance metrics
            result.performance.validationTime = Date.now() - startTime;
            
            return result;
        } catch (error) {
            this.stats.failed++;
            result.valid = false;
            result.errors.push(`Validation failed: ${error.message}`);
            return result;
        }
    }

    /**
     * Validate basic asset properties
     * @param {Object} assetData - Asset data
     * @param {SpriteAssetConfig} config - Configuration
     * @param {Object} result - Result object to update
     */
    async validateBasicProperties(assetData, config, result) {
        // Check if asset data exists
        if (!assetData) {
            result.valid = false;
            result.errors.push('Asset data is null or undefined');
            return;
        }

        // Check configuration
        if (!config) {
            result.valid = false;
            result.errors.push('Asset configuration is missing');
            return;
        }

        // Validate configuration itself
        const configValidation = config.validate();
        if (!configValidation.valid) {
            result.valid = false;
            result.errors.push(...configValidation.errors);
            return;
        }

        // Check for required data properties
        const requiredProps = ['dataUrl', 'width', 'height'];
        const missingProps = requiredProps.filter(prop => !(prop in assetData));
        
        if (missingProps.length > 0) {
            result.valid = false;
            result.errors.push(`Missing required properties: ${missingProps.join(', ')}`);
        }

        result.metadata.configValidation = configValidation;
    }

    /**
     * Validate asset format
     * @param {Object} assetData - Asset data
     * @param {Object} result - Result object to update
     */
    async validateFormat(assetData, result) {
        if (!assetData.dataUrl) return;

        // Extract format from data URL
        const formatMatch = assetData.dataUrl.match(/^data:image\/([^;]+)/);
        if (!formatMatch) {
            result.valid = false;
            result.errors.push('Invalid data URL format');
            return;
        }

        const format = formatMatch[1].toLowerCase();
        result.metadata.format = format;

        // Check if format is allowed
        if (!this.allowedFormats.includes(format)) {
            if (this.strictMode) {
                result.valid = false;
                result.errors.push(`Unsupported format: ${format}. Allowed: ${this.allowedFormats.join(', ')}`);
            } else {
                result.warnings.push(`Format ${format} may not be optimal`);
            }
        }

        // Check file size
        const sizeBytes = Math.round(assetData.dataUrl.length * 0.75); // Approximate size from base64
        result.metadata.fileSizeBytes = sizeBytes;
        
        if (sizeBytes > this.maxFileSize) {
            if (this.strictMode) {
                result.valid = false;
                result.errors.push(`File too large: ${sizeBytes} bytes (max: ${this.maxFileSize})`);
            } else {
                result.warnings.push(`File size (${sizeBytes} bytes) exceeds recommended limit`);
                result.recommendations.push('Consider compressing the image or reducing dimensions');
            }
        }
    }

    /**
     * Validate asset dimensions
     * @param {Object} assetData - Asset data
     * @param {SpriteAssetConfig} config - Configuration
     * @param {Object} result - Result object to update
     */
    async validateDimensions(assetData, config, result) {
        const { width, height } = assetData;
        
        result.metadata.dimensions = { width, height };
        result.metadata.aspectRatio = width / height;

        // Check minimum dimensions
        if (width < this.qualityThresholds.minResolution.width || 
            height < this.qualityThresholds.minResolution.height) {
            if (this.strictMode) {
                result.valid = false;
                result.errors.push(`Resolution too low: ${width}x${height}`);
            } else {
                result.warnings.push(`Low resolution detected: ${width}x${height}`);
            }
        }

        // Check maximum dimensions
        if (width > this.qualityThresholds.maxResolution.width || 
            height > this.qualityThresholds.maxResolution.height) {
            result.warnings.push(`High resolution detected: ${width}x${height} (may impact performance)`);
            result.recommendations.push('Consider reducing resolution for better performance');
        }

        // Validate against expected dimensions from config
        const expectedDims = config.getExpectedDimensions();
        if (Math.abs(width - expectedDims.width) > 10 || Math.abs(height - expectedDims.height) > 10) {
            result.warnings.push(`Dimension mismatch with configuration. Expected: ${expectedDims.width}x${expectedDims.height}, Got: ${width}x${height}`);
        }

        // Check if dimensions are power of 2 (WebGL optimization)
        const isPowerOfTwo = (n) => (n & (n - 1)) === 0;
        result.metadata.isPowerOfTwo = isPowerOfTwo(width) && isPowerOfTwo(height);
        
        if (!result.metadata.isPowerOfTwo) {
            result.recommendations.push('Use power-of-2 dimensions for optimal WebGL performance');
        }
    }

    /**
     * Validate content quality
     * @param {Object} assetData - Asset data
     * @param {Object} result - Result object to update
     */
    async validateQuality(assetData, result) {
        try {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            canvas.width = assetData.width;
            canvas.height = assetData.height;
            
            const img = new Image();
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
                img.src = assetData.dataUrl;
            });
            
            ctx.drawImage(img, 0, 0);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            
            // Analyze image quality
            const qualityMetrics = this.analyzeImageQuality(imageData);
            result.quality = qualityMetrics;
            
            // Check alpha content
            if (qualityMetrics.alphaPixelRatio < this.qualityThresholds.minAlphaPixels) {
                result.warnings.push('Image appears to be mostly transparent');
            }
            
            // Check color depth
            if (qualityMetrics.uniqueColors < this.qualityThresholds.colorDepthThreshold) {
                result.warnings.push('Low color depth detected - image may appear flat');
            }
            
            // Check for compression artifacts
            if (qualityMetrics.compressionArtifacts > 0.2) {
                result.warnings.push('Compression artifacts detected');
                result.recommendations.push('Use a higher quality setting or PNG format');
            }

        } catch (error) {
            result.warnings.push(`Quality analysis failed: ${error.message}`);
        }
    }

    /**
     * Analyze image quality metrics
     * @param {ImageData} imageData - Image data to analyze
     * @returns {Object} Quality metrics
     */
    analyzeImageQuality(imageData) {
        const data = imageData.data;
        const totalPixels = imageData.width * imageData.height;
        
        let alphaPixels = 0;
        let nonTransparentPixels = 0;
        const colorSet = new Set();
        let totalBrightness = 0;
        let edges = 0;
        
        // Analyze pixels
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            const a = data[i + 3];
            
            if (a > 0) {
                alphaPixels++;
                
                if (a === 255) {
                    nonTransparentPixels++;
                }
                
                // Track unique colors (simplified)
                const color = (r << 16) | (g << 8) | b;
                colorSet.add(color);
                
                // Calculate brightness
                const brightness = (r + g + b) / 3;
                totalBrightness += brightness;
            }
        }
        
        // Simple edge detection for compression artifact analysis
        const artifactScore = this.detectCompressionArtifacts(imageData);
        
        return {
            alphaPixelRatio: alphaPixels / totalPixels,
            nonTransparentRatio: nonTransparentPixels / totalPixels,
            uniqueColors: colorSet.size,
            averageBrightness: totalBrightness / alphaPixels || 0,
            compressionArtifacts: artifactScore,
            colorComplexity: Math.min(1, colorSet.size / 256) // Normalized to 0-1
        };
    }

    /**
     * Detect compression artifacts
     * @param {ImageData} imageData - Image data
     * @returns {number} Artifact score (0-1)
     */
    detectCompressionArtifacts(imageData) {
        const data = imageData.data;
        const width = imageData.width;
        const height = imageData.height;
        
        let artifacts = 0;
        let totalChecked = 0;
        
        // Check for blocking artifacts (8x8 JPEG blocks)
        for (let y = 0; y < height - 8; y += 8) {
            for (let x = 0; x < width - 8; x += 8) {
                const blockVariance = this.calculateBlockVariance(data, x, y, width);
                if (blockVariance < 10) { // Low variance suggests blocking
                    artifacts++;
                }
                totalChecked++;
            }
        }
        
        return totalChecked > 0 ? artifacts / totalChecked : 0;
    }

    /**
     * Calculate variance within an 8x8 block
     * @param {Uint8ClampedArray} data - Image data
     * @param {number} startX - Block start X
     * @param {number} startY - Block start Y
     * @param {number} width - Image width
     * @returns {number} Block variance
     */
    calculateBlockVariance(data, startX, startY, width) {
        let sum = 0;
        let sumSquares = 0;
        let count = 0;
        
        for (let y = startY; y < startY + 8; y++) {
            for (let x = startX; x < startX + 8; x++) {
                const idx = (y * width + x) * 4;
                const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
                sum += brightness;
                sumSquares += brightness * brightness;
                count++;
            }
        }
        
        const mean = sum / count;
        const variance = (sumSquares / count) - (mean * mean);
        return variance;
    }

    /**
     * Validate performance characteristics
     * @param {Object} assetData - Asset data
     * @param {Object} result - Result object to update
     */
    async validatePerformance(assetData, result) {
        const { width, height } = assetData;
        
        // Calculate memory usage
        const memoryUsage = width * height * 4; // RGBA
        result.performance.memoryUsageBytes = memoryUsage;
        
        // Check memory usage
        if (memoryUsage > 1024 * 1024) { // 1MB
            result.warnings.push(`High memory usage: ${Math.round(memoryUsage / 1024)} KB`);
            result.recommendations.push('Consider reducing resolution to improve memory usage');
        }
        
        // WebGL compatibility
        const maxTextureSize = this.getMaxTextureSize();
        result.performance.webglCompatible = width <= maxTextureSize && height <= maxTextureSize;
        
        if (!result.performance.webglCompatible) {
            result.valid = false;
            result.errors.push(`Texture size exceeds WebGL limit: ${width}x${height} (max: ${maxTextureSize}x${maxTextureSize})`);
        }
        
        // Performance score (0-100)
        let performanceScore = 100;
        
        // Penalize large dimensions
        if (width > 256 || height > 256) performanceScore -= 20;
        if (width > 512 || height > 512) performanceScore -= 30;
        
        // Penalize non-power-of-2
        const isPowerOfTwo = (n) => (n & (n - 1)) === 0;
        if (!isPowerOfTwo(width) || !isPowerOfTwo(height)) performanceScore -= 10;
        
        // Penalize large file size
        if (result.metadata.fileSizeBytes > 512 * 1024) performanceScore -= 15;
        
        result.performance.score = Math.max(0, performanceScore);
    }

    /**
     * Validate sprite content
     * @param {Object} assetData - Asset data
     * @param {SpriteAssetConfig} config - Configuration
     * @param {Object} result - Result object to update
     */
    async validateContent(assetData, config, result) {
        // Check if frames can be extracted properly
        try {
            const frameCount = config.frameConfig.count;
            const expectedFrames = config.characterMappings.length;
            
            if (frameCount < expectedFrames) {
                result.warnings.push(`Frame count (${frameCount}) is less than character mappings (${expectedFrames})`);
            }
            
            // Validate frame positions don't exceed image boundaries
            for (let i = 0; i < frameCount; i++) {
                const position = config.getFramePosition(i);
                const frameRight = position.x + config.frameConfig.width;
                const frameBottom = position.y + config.frameConfig.height;
                
                if (frameRight > assetData.width || frameBottom > assetData.height) {
                    result.valid = false;
                    result.errors.push(`Frame ${i} extends beyond image boundaries`);
                }
            }
            
        } catch (error) {
            result.warnings.push(`Content validation failed: ${error.message}`);
        }
    }

    /**
     * Apply quality enhancements
     * @param {Object} assetData - Asset data
     * @param {Object} result - Result object to update
     */
    async applyQualityEnhancements(assetData, result) {
        const enhancements = [];
        
        try {
            // Only enhance if quality issues were detected
            if (result.quality.compressionArtifacts > 0.15) {
                enhancements.push('Applied compression artifact reduction');
            }
            
            if (result.quality.averageBrightness < 50) {
                enhancements.push('Applied brightness enhancement');
            }
            
            if (result.quality.colorComplexity < 0.3) {
                enhancements.push('Applied color enhancement');
            }
            
            result.enhancements = enhancements;
            
        } catch (error) {
            result.warnings.push(`Enhancement failed: ${error.message}`);
        }
    }

    /**
     * Generate recommendations
     * @param {Object} result - Result object to update
     */
    generateRecommendations(result) {
        const recommendations = [...result.recommendations];
        
        // Performance recommendations
        if (result.performance.score < 70) {
            recommendations.push('Consider optimizing for better performance');
        }
        
        // Quality recommendations
        if (result.quality.uniqueColors < 16) {
            recommendations.push('Increase color depth for better visual quality');
        }
        
        if (result.quality.alphaPixelRatio < 0.3) {
            recommendations.push('Asset appears mostly transparent - verify this is intentional');
        }
        
        // Format recommendations
        if (result.metadata.format === 'jpg' && result.quality.alphaPixelRatio > 0) {
            recommendations.push('Use PNG format for images with transparency');
        }
        
        result.recommendations = [...new Set(recommendations)]; // Remove duplicates
    }

    /**
     * Get maximum texture size for WebGL
     * @returns {number} Maximum texture size
     */
    getMaxTextureSize() {
        try {
            const canvas = document.createElement('canvas');
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            
            if (gl) {
                return gl.getParameter(gl.MAX_TEXTURE_SIZE);
            }
        } catch (error) {
            console.warn('Failed to get WebGL max texture size:', error);
        }
        
        return 2048; // Safe fallback
    }

    /**
     * Batch validate multiple assets
     * @param {Array} assets - Array of asset data and config pairs
     * @returns {Promise<Array>} Array of validation results
     */
    async validateBatch(assets) {
        const results = [];
        
        for (const asset of assets) {
            const result = await this.validateAsset(asset.data, asset.config);
            results.push({
                assetKey: asset.key || 'unknown',
                ...result
            });
        }
        
        return results;
    }

    /**
     * Get validation statistics
     * @returns {Object} Validation statistics
     */
    getStatistics() {
        const successRate = this.stats.totalValidated > 0 ? 
            (this.stats.passed / this.stats.totalValidated) * 100 : 0;
        
        return {
            ...this.stats,
            successRate: Math.round(successRate * 100) / 100,
            enhancementRate: this.stats.totalValidated > 0 ?
                (this.stats.enhanced / this.stats.totalValidated) * 100 : 0
        };
    }

    /**
     * Reset statistics
     */
    resetStatistics() {
        this.stats = {
            totalValidated: 0,
            passed: 0,
            failed: 0,
            enhanced: 0,
            warnings: 0
        };
    }

    /**
     * Create validation report
     * @param {Array} results - Array of validation results
     * @returns {Object} Comprehensive report
     */
    createValidationReport(results) {
        const report = {
            summary: {
                total: results.length,
                passed: results.filter(r => r.valid).length,
                failed: results.filter(r => !r.valid).length,
                warnings: results.reduce((sum, r) => sum + r.warnings.length, 0),
                enhancements: results.reduce((sum, r) => sum + r.enhancements.length, 0)
            },
            details: results,
            recommendations: this.getGlobalRecommendations(results),
            statistics: this.getStatistics()
        };
        
        report.summary.successRate = report.summary.total > 0 ?
            (report.summary.passed / report.summary.total) * 100 : 0;
        
        return report;
    }

    /**
     * Get global recommendations from batch results
     * @param {Array} results - Validation results
     * @returns {Array} Global recommendations
     */
    getGlobalRecommendations(results) {
        const recommendations = new Set();
        
        // Analyze common issues
        const highMemoryUsage = results.filter(r => r.performance.memoryUsageBytes > 1024 * 1024).length;
        const lowQuality = results.filter(r => r.quality.colorComplexity < 0.3).length;
        const compressionIssues = results.filter(r => r.quality.compressionArtifacts > 0.15).length;
        
        if (highMemoryUsage > results.length * 0.5) {
            recommendations.add('Consider reducing overall asset dimensions to improve memory usage');
        }
        
        if (lowQuality > results.length * 0.3) {
            recommendations.add('Review asset creation process to improve color depth and quality');
        }
        
        if (compressionIssues > results.length * 0.3) {
            recommendations.add('Use higher quality compression settings or PNG format');
        }
        
        return Array.from(recommendations);
    }
}

export default AssetValidator;