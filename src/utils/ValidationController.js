/**
 * ValidationController - Comprehensive asset validation and integrity checking
 * Ensures asset quality, license compliance, and performance standards
 */

class ValidationController {
    constructor() {
        this.validationRules = new Map();
        this.validationHistory = new Map();
        this.performanceMetrics = new Map();
        this.initializeDefaultRules();
    }

    /**
     * Initialize default validation rules
     */
    initializeDefaultRules() {
        // File format validation
        this.addValidationRule('fileFormat', {
            name: 'File Format Validation',
            validate: (asset, config) => this.validateFileFormat(asset, config),
            required: true,
            weight: 10
        });

        // Dimension validation
        this.addValidationRule('dimensions', {
            name: 'Dimension Validation',
            validate: (asset, config) => this.validateDimensions(asset, config),
            required: true,
            weight: 9
        });

        // Performance validation
        this.addValidationRule('performance', {
            name: 'Performance Impact',
            validate: (asset, config) => this.validatePerformance(asset, config),
            required: false,
            weight: 7
        });

        // License compliance
        this.addValidationRule('license', {
            name: 'License Compliance',
            validate: (asset, config) => this.validateLicense(asset, config),
            required: true,
            weight: 8
        });

        // Content safety
        this.addValidationRule('contentSafety', {
            name: 'Content Safety',
            validate: (asset, config) => this.validateContentSafety(asset, config),
            required: true,
            weight: 6
        });
    }

    /**
     * Add custom validation rule
     * @param {string} name - Rule name
     * @param {Object} rule - Rule definition
     */
    addValidationRule(name, rule) {
        if (!rule.validate || typeof rule.validate !== 'function') {
            throw new Error('Validation rule must have a validate function');
        }
        
        this.validationRules.set(name, {
            name: rule.name || name,
            validate: rule.validate,
            required: rule.required !== false,
            weight: rule.weight || 5,
            enabled: rule.enabled !== false
        });
    }

    /**
     * Validate asset with all applicable rules
     * @param {Object} asset - Asset data to validate
     * @param {Object} config - Asset configuration
     * @returns {Promise<Object>} Validation result
     */
    async validateAsset(asset, config) {
        const startTime = performance.now();
        const results = {
            valid: true,
            score: 0,
            maxScore: 0,
            errors: [],
            warnings: [],
            info: [],
            rules: new Map(),
            metadata: {
                assetKey: config.key,
                validatedAt: new Date().toISOString(),
                validationTime: 0
            }
        };

        // Run all validation rules
        for (const [ruleName, rule] of this.validationRules) {
            if (!rule.enabled) continue;

            try {
                const ruleResult = await this.runValidationRule(rule, asset, config);
                results.rules.set(ruleName, ruleResult);
                
                // Update overall results
                results.maxScore += rule.weight;
                
                if (ruleResult.passed) {
                    results.score += rule.weight;
                } else {
                    if (rule.required) {
                        results.valid = false;
                        results.errors.push({
                            rule: ruleName,
                            message: ruleResult.message,
                            severity: 'error'
                        });
                    } else {
                        results.warnings.push({
                            rule: ruleName,
                            message: ruleResult.message,
                            severity: 'warning'
                        });
                    }
                }

                // Add informational messages
                if (ruleResult.info) {
                    results.info.push({
                        rule: ruleName,
                        message: ruleResult.info,
                        severity: 'info'
                    });
                }

            } catch (error) {
                console.error(`Validation rule ${ruleName} failed:`, error);
                results.errors.push({
                    rule: ruleName,
                    message: `Rule execution failed: ${error.message}`,
                    severity: 'error'
                });
                results.valid = false;
            }
        }

        // Calculate final metrics
        results.metadata.validationTime = performance.now() - startTime;
        results.scorePercentage = results.maxScore > 0 ? (results.score / results.maxScore) * 100 : 0;

        // Store validation history
        this.validationHistory.set(config.key, results);

        return results;
    }

    /**
     * Run individual validation rule
     * @param {Object} rule - Validation rule
     * @param {Object} asset - Asset data
     * @param {Object} config - Asset configuration
     * @returns {Promise<Object>} Rule validation result
     */
    async runValidationRule(rule, asset, config) {
        const startTime = performance.now();
        
        try {
            const result = await rule.validate(asset, config);
            const executionTime = performance.now() - startTime;

            return {
                passed: result.passed !== false,
                message: result.message || `${rule.name} validation completed`,
                info: result.info,
                details: result.details,
                executionTime: executionTime
            };
        } catch (error) {
            return {
                passed: false,
                message: `${rule.name} validation failed: ${error.message}`,
                executionTime: performance.now() - startTime,
                error: error
            };
        }
    }

    /**
     * Validate file format and basic properties
     * @param {Object} asset - Asset data
     * @param {Object} config - Asset configuration
     * @returns {Object} Validation result
     */
    validateFileFormat(asset, config) {
        const supportedFormats = ['png', 'jpg', 'jpeg', 'svg', 'webp'];
        const extension = config.path ? config.path.split('.').pop().toLowerCase() : 'unknown';

        if (!supportedFormats.includes(extension)) {
            return {
                passed: false,
                message: `Unsupported file format: ${extension}. Supported: ${supportedFormats.join(', ')}`,
                details: { extension, supportedFormats }
            };
        }

        // Check if asset has required properties
        if (!asset.texture && !asset.canvas) {
            return {
                passed: false,
                message: 'Asset missing texture or canvas data',
                details: { hasTexture: !!asset.texture, hasCanvas: !!asset.canvas }
            };
        }

        return {
            passed: true,
            message: `File format ${extension} is supported`,
            info: `Asset format: ${asset.format || 'unknown'}`,
            details: { extension, format: asset.format }
        };
    }

    /**
     * Validate asset dimensions
     * @param {Object} asset - Asset data
     * @param {Object} config - Asset configuration
     * @returns {Object} Validation result
     */
    validateDimensions(asset, config) {
        const { dimensions } = asset;
        const errors = [];
        const warnings = [];

        if (!dimensions) {
            return {
                passed: false,
                message: 'Asset dimensions not available',
                details: { hasDimensions: false }
            };
        }

        // Check minimum dimensions
        if (dimensions.width < config.frameWidth) {
            errors.push(`Width ${dimensions.width} < required ${config.frameWidth}`);
        }

        if (dimensions.height < config.frameHeight) {
            errors.push(`Height ${dimensions.height} < required ${config.frameHeight}`);
        }

        // Check aspect ratio if specified
        if (config.frameCount) {
            const expectedWidth = config.frameCount * config.frameWidth;
            const widthRatio = dimensions.width / expectedWidth;
            
            if (Math.abs(widthRatio - 1) > 0.1) {
                warnings.push(`Width ratio ${widthRatio.toFixed(2)} differs from expected 1.0`);
            }
        }

        // Check for power-of-two dimensions (performance optimization)
        if (!this.isPowerOfTwo(dimensions.width) || !this.isPowerOfTwo(dimensions.height)) {
            warnings.push('Non-power-of-two dimensions may impact GPU performance');
        }

        const passed = errors.length === 0;
        const message = passed 
            ? `Dimensions ${dimensions.width}x${dimensions.height} are valid`
            : `Dimension validation failed: ${errors.join(', ')}`;

        return {
            passed,
            message,
            info: warnings.length > 0 ? warnings.join('; ') : undefined,
            details: {
                dimensions,
                expectedWidth: config.frameCount * config.frameWidth,
                expectedHeight: config.frameHeight,
                errors,
                warnings
            }
        };
    }

    /**
     * Validate performance impact
     * @param {Object} asset - Asset data
     * @param {Object} config - Asset configuration
     * @returns {Object} Validation result
     */
    validatePerformance(asset, config) {
        const { dimensions } = asset;
        const warnings = [];
        const info = [];

        // Calculate memory usage estimate
        const pixelCount = dimensions.width * dimensions.height;
        const estimatedMemory = pixelCount * 4; // RGBA = 4 bytes per pixel
        const memoryMB = estimatedMemory / (1024 * 1024);

        // Performance thresholds
        const maxMemoryMB = 50; // 50MB threshold
        const maxPixelCount = 2048 * 2048; // 4M pixels
        const maxDimension = 4096;

        if (memoryMB > maxMemoryMB) {
            warnings.push(`High memory usage: ${memoryMB.toFixed(1)}MB (max recommended: ${maxMemoryMB}MB)`);
        }

        if (pixelCount > maxPixelCount) {
            warnings.push(`High pixel count: ${pixelCount.toLocaleString()} (max recommended: ${maxPixelCount.toLocaleString()})`);
        }

        if (dimensions.width > maxDimension || dimensions.height > maxDimension) {
            warnings.push(`Large dimensions may impact GPU texture limits`);
        }

        info.push(`Estimated memory: ${memoryMB.toFixed(1)}MB`);
        info.push(`Pixel count: ${pixelCount.toLocaleString()}`);

        this.performanceMetrics.set(config.key, {
            memoryMB,
            pixelCount,
            dimensions: dimensions
        });

        return {
            passed: true,
            message: `Performance impact: ${memoryMB.toFixed(1)}MB memory usage`,
            info: info.join('; '),
            details: {
                memoryMB,
                pixelCount,
                warnings,
                thresholds: { maxMemoryMB, maxPixelCount, maxDimension }
            }
        };
    }

    /**
     * Validate license compliance
     * @param {Object} asset - Asset data
     * @param {Object} config - Asset configuration
     * @returns {Promise<Object>} Validation result
     */
    async validateLicense(asset, config) {
        try {
            // Load metadata if available
            const metadataPath = config.metadata || `assets/metadata/${config.key}.json`;
            const metadata = await this.loadMetadata(metadataPath);

            if (!metadata) {
                return {
                    passed: false,
                    message: 'No license metadata found',
                    details: { metadataPath, hasMetadata: false }
                };
            }

            const validLicenses = ['CC0', 'CC0 1.0', 'Public Domain', 'MIT', 'Apache 2.0', 'Generated'];
            const license = metadata.license || metadata.attributions?.[0]?.license;

            if (!license) {
                return {
                    passed: false,
                    message: 'No license information found in metadata',
                    details: { metadata, hasLicense: false }
                };
            }

            const isValidLicense = validLicenses.some(valid => 
                license.toLowerCase().includes(valid.toLowerCase())
            );

            if (!isValidLicense) {
                return {
                    passed: false,
                    message: `License "${license}" may not be suitable for commercial use`,
                    details: { license, validLicenses }
                };
            }

            return {
                passed: true,
                message: `License "${license}" is valid`,
                info: metadata.author ? `Author: ${metadata.author}` : undefined,
                details: { license, metadata }
            };

        } catch (error) {
            return {
                passed: false,
                message: `License validation failed: ${error.message}`,
                details: { error: error.message }
            };
        }
    }

    /**
     * Validate content safety (basic checks)
     * @param {Object} asset - Asset data
     * @param {Object} config - Asset configuration
     * @returns {Object} Validation result
     */
    validateContentSafety(asset, config) {
        // Basic content safety checks
        const warnings = [];

        // Check for reasonable file size (basic integrity check)
        if (asset.canvas) {
            const canvas = asset.canvas;
            const imageData = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
            const pixels = imageData.data;
            
            // Check for completely transparent or solid colors (may indicate corruption)
            let transparentPixels = 0;
            let solidPixels = 0;
            
            for (let i = 0; i < pixels.length; i += 4) {
                if (pixels[i + 3] === 0) transparentPixels++;
                if (pixels[i] === pixels[i + 1] && pixels[i + 1] === pixels[i + 2]) solidPixels++;
            }
            
            const totalPixels = pixels.length / 4;
            const transparentRatio = transparentPixels / totalPixels;
            const solidRatio = solidPixels / totalPixels;
            
            if (transparentRatio > 0.9) {
                warnings.push('Asset is mostly transparent');
            }
            
            if (solidRatio > 0.8) {
                warnings.push('Asset has very uniform colors');
            }
        }

        return {
            passed: true,
            message: 'Content safety checks passed',
            info: warnings.length > 0 ? warnings.join('; ') : 'No content issues detected',
            details: { warnings }
        };
    }

    /**
     * Load metadata file
     * @param {string} path - Metadata file path
     * @returns {Promise<Object|null>} Metadata or null if not found
     */
    async loadMetadata(path) {
        try {
            const response = await fetch(path);
            if (!response.ok) return null;
            return await response.json();
        } catch (error) {
            console.warn(`Could not load metadata from ${path}:`, error.message);
            return null;
        }
    }

    /**
     * Check if number is power of two
     * @param {number} value - Number to check
     * @returns {boolean} True if power of two
     */
    isPowerOfTwo(value) {
        return (value & (value - 1)) === 0 && value > 0;
    }

    /**
     * Get validation history for an asset
     * @param {string} assetKey - Asset key
     * @returns {Object|null} Validation results or null
     */
    getValidationHistory(assetKey) {
        return this.validationHistory.get(assetKey) || null;
    }

    /**
     * Get performance metrics for an asset
     * @param {string} assetKey - Asset key
     * @returns {Object|null} Performance metrics or null
     */
    getPerformanceMetrics(assetKey) {
        return this.performanceMetrics.get(assetKey) || null;
    }

    /**
     * Get validation statistics
     * @returns {Object} Validation statistics
     */
    getValidationStatistics() {
        const validations = Array.from(this.validationHistory.values());
        const totalValidations = validations.length;
        const passedValidations = validations.filter(v => v.valid).length;
        const avgScore = validations.reduce((sum, v) => sum + v.scorePercentage, 0) / totalValidations || 0;
        const avgTime = validations.reduce((sum, v) => sum + v.metadata.validationTime, 0) / totalValidations || 0;

        return {
            totalValidations,
            passedValidations,
            failedValidations: totalValidations - passedValidations,
            successRate: totalValidations > 0 ? (passedValidations / totalValidations) * 100 : 0,
            averageScore: avgScore,
            averageValidationTime: avgTime,
            enabledRules: Array.from(this.validationRules.values()).filter(r => r.enabled).length
        };
    }

    /**
     * Reset validation history and metrics
     */
    clearHistory() {
        this.validationHistory.clear();
        this.performanceMetrics.clear();
    }
}

export default ValidationController;