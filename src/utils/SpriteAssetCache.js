/**
 * SpriteAssetCache - High-performance caching system for sprite assets
 * Provides memory and localStorage caching with automatic expiration and cleanup
 */
class SpriteAssetCache {
    constructor(options = {}) {
        this.maxCacheSize = options.maxCacheSize || 50;
        this.cacheExpiry = options.cacheExpiry || 24 * 60 * 60 * 1000; // 24 hours
        this.enablePersistent = options.enablePersistent !== false;
        this.enableMemoryCache = options.enableMemoryCache !== false;
        this.compressionEnabled = options.compressionEnabled !== false;
        
        // In-memory cache for fast access
        this.memoryCache = new Map();
        
        // Usage tracking for LRU eviction
        this.usageTracker = new Map();
        
        // Cache statistics
        this.stats = {
            hits: 0,
            misses: 0,
            evictions: 0,
            compressionSavings: 0
        };

        // Initialize persistent cache
        this.persistentCacheKey = 'sprite_asset_cache_v1';
        this.initializePersistentCache();
    }

    /**
     * Initialize persistent cache from localStorage
     */
    initializePersistentCache() {
        if (!this.enablePersistent || typeof localStorage === 'undefined') {
            return;
        }

        try {
            const cachedData = localStorage.getItem(this.persistentCacheKey);
            if (cachedData) {
                const parsed = JSON.parse(cachedData);
                
                // Load non-expired entries into memory cache
                const now = Date.now();
                for (const [key, entry] of Object.entries(parsed)) {
                    if (entry.timestamp + this.cacheExpiry > now) {
                        this.memoryCache.set(key, entry);
                        this.usageTracker.set(key, entry.timestamp);
                    }
                }
            }
        } catch (error) {
            console.warn('Failed to initialize persistent cache:', error);
            this.clearPersistentCache();
        }
    }

    /**
     * Get asset from cache
     * @param {string} url - Asset URL
     * @returns {Promise<Object|null>} Cached asset data or null if not found
     */
    async getAsset(url) {
        const cacheKey = this.generateCacheKey(url);
        
        // Check memory cache first
        if (this.memoryCache.has(cacheKey)) {
            const entry = this.memoryCache.get(cacheKey);
            
            if (this.isValidCacheEntry(entry)) {
                this.updateUsage(cacheKey);
                this.stats.hits++;
                
                // Decompress if needed
                return await this.decompressData(entry.data);
            } else {
                // Remove expired entry
                this.removeFromCache(cacheKey);
            }
        }

        this.stats.misses++;
        return null;
    }

    /**
     * Store asset in cache
     * @param {string} url - Asset URL
     * @param {Object} data - Asset data to cache
     * @param {Object} metadata - Additional metadata
     * @returns {Promise<boolean>} True if cached successfully
     */
    async setAsset(url, data, metadata = {}) {
        try {
            const cacheKey = this.generateCacheKey(url);
            
            // Compress data if enabled
            const compressedData = await this.compressData(data);
            
            const entry = {
                data: compressedData,
                timestamp: Date.now(),
                url,
                metadata: {
                    originalSize: this.calculateDataSize(data),
                    compressedSize: this.calculateDataSize(compressedData),
                    type: metadata.type || 'sprite',
                    ...metadata
                }
            };

            // Update compression savings stats
            if (compressedData !== data) {
                this.stats.compressionSavings += entry.metadata.originalSize - entry.metadata.compressedSize;
            }

            // Ensure cache size limit
            await this.ensureCacheSpace();

            // Store in memory cache
            if (this.enableMemoryCache) {
                this.memoryCache.set(cacheKey, entry);
                this.updateUsage(cacheKey);
            }

            // Store in persistent cache
            if (this.enablePersistent) {
                await this.updatePersistentCache(cacheKey, entry);
            }

            return true;
        } catch (error) {
            console.error('Failed to cache asset:', error);
            return false;
        }
    }

    /**
     * Download and cache asset
     * @param {string} url - Asset URL to download
     * @param {Object} options - Download options
     * @returns {Promise<Object>} Downloaded and cached asset data
     */
    async downloadAndCacheAsset(url, options = {}) {
        // Check cache first
        const cached = await this.getAsset(url);
        if (cached) {
            return cached;
        }

        try {
            // Download the asset
            const response = await this.downloadAsset(url, options);
            
            // Cache the result
            await this.setAsset(url, response, {
                type: 'downloaded',
                downloadTime: Date.now(),
                size: response.size || 0
            });

            return response;
        } catch (error) {
            console.error('Failed to download and cache asset:', error);
            throw error;
        }
    }

    /**
     * Download asset from URL
     * @param {string} url - Asset URL
     * @param {Object} options - Download options
     * @returns {Promise<Object>} Downloaded asset data
     */
    async downloadAsset(url, options = {}) {
        const {
            timeout = 10000,
            retries = 2,
            headers = {}
        } = options;

        for (let attempt = 0; attempt <= retries; attempt++) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), timeout);

                const response = await fetch(url, {
                    signal: controller.signal,
                    headers: {
                        'Accept': 'image/*',
                        ...headers
                    }
                });

                clearTimeout(timeoutId);

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }

                const blob = await response.blob();
                const dataUrl = await this.blobToDataUrl(blob);

                return {
                    dataUrl,
                    blob,
                    size: blob.size,
                    type: blob.type,
                    url,
                    downloadedAt: Date.now()
                };
            } catch (error) {
                if (attempt === retries) {
                    throw new Error(`Failed to download asset after ${retries + 1} attempts: ${error.message}`);
                }
                
                // Wait before retry with exponential backoff
                await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }

    /**
     * Convert blob to data URL
     * @param {Blob} blob - Blob to convert
     * @returns {Promise<string>} Data URL
     */
    blobToDataUrl(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    /**
     * Generate cache key from URL
     * @param {string} url - Asset URL
     * @returns {string} Cache key
     */
    generateCacheKey(url) {
        // Simple hash function for URL
        let hash = 0;
        for (let i = 0; i < url.length; i++) {
            const char = url.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return `sprite_${Math.abs(hash).toString(36)}`;
    }

    /**
     * Check if cache entry is valid
     * @param {Object} entry - Cache entry
     * @returns {boolean} True if valid
     */
    isValidCacheEntry(entry) {
        if (!entry || !entry.timestamp) {
            return false;
        }
        
        const now = Date.now();
        return (now - entry.timestamp) < this.cacheExpiry;
    }

    /**
     * Update usage tracking for LRU
     * @param {string} key - Cache key
     */
    updateUsage(key) {
        this.usageTracker.set(key, Date.now());
    }

    /**
     * Ensure cache doesn't exceed size limit
     */
    async ensureCacheSpace() {
        if (this.memoryCache.size < this.maxCacheSize) {
            return;
        }

        // Find least recently used entries
        const sortedEntries = Array.from(this.usageTracker.entries())
            .sort((a, b) => a[1] - b[1]); // Sort by timestamp ascending

        // Remove oldest entries until under limit
        const entriesToRemove = sortedEntries.slice(0, sortedEntries.length - this.maxCacheSize + 1);
        
        for (const [key] of entriesToRemove) {
            this.removeFromCache(key);
            this.stats.evictions++;
        }
    }

    /**
     * Remove entry from cache
     * @param {string} key - Cache key to remove
     */
    removeFromCache(key) {
        this.memoryCache.delete(key);
        this.usageTracker.delete(key);
    }

    /**
     * Compress data for storage
     * @param {Object} data - Data to compress
     * @returns {Promise<Object>} Compressed data
     */
    async compressData(data) {
        if (!this.compressionEnabled) {
            return data;
        }

        try {
            // Simple JSON compression using string manipulation
            // In a real implementation, you might use a compression library
            if (typeof data === 'object') {
                const jsonString = JSON.stringify(data);
                
                // Simple compression: remove unnecessary whitespace and use shorter keys
                const compressed = jsonString
                    .replace(/\s+/g, '')
                    .replace(/"dataUrl"/g, '"d"')
                    .replace(/"timestamp"/g, '"t"')
                    .replace(/"metadata"/g, '"m"');
                
                return {
                    compressed: true,
                    data: compressed
                };
            }
        } catch (error) {
            console.warn('Compression failed, storing uncompressed:', error);
        }

        return data;
    }

    /**
     * Decompress data from storage
     * @param {Object} data - Data to decompress
     * @returns {Promise<Object>} Decompressed data
     */
    async decompressData(data) {
        if (!data || !data.compressed) {
            return data;
        }

        try {
            const decompressed = data.data
                .replace(/"d"/g, '"dataUrl"')
                .replace(/"t"/g, '"timestamp"')
                .replace(/"m"/g, '"metadata"');
            
            return JSON.parse(decompressed);
        } catch (error) {
            console.error('Decompression failed:', error);
            return data;
        }
    }

    /**
     * Calculate approximate data size
     * @param {Object} data - Data to measure
     * @returns {number} Size in bytes
     */
    calculateDataSize(data) {
        if (typeof data === 'string') {
            return data.length * 2; // Approximate for UTF-16
        }
        
        if (typeof data === 'object') {
            return JSON.stringify(data).length * 2;
        }
        
        return 0;
    }

    /**
     * Update persistent cache in localStorage
     * @param {string} key - Cache key
     * @param {Object} entry - Cache entry
     */
    async updatePersistentCache(key, entry) {
        if (!this.enablePersistent || typeof localStorage === 'undefined') {
            return;
        }

        try {
            const existingData = localStorage.getItem(this.persistentCacheKey);
            const cache = existingData ? JSON.parse(existingData) : {};
            
            cache[key] = entry;
            
            // Clean up expired entries
            const now = Date.now();
            Object.keys(cache).forEach(cacheKey => {
                if (cache[cacheKey].timestamp + this.cacheExpiry <= now) {
                    delete cache[cacheKey];
                }
            });
            
            localStorage.setItem(this.persistentCacheKey, JSON.stringify(cache));
        } catch (error) {
            console.warn('Failed to update persistent cache:', error);
            
            // If localStorage is full, clear and try again
            if (error.name === 'QuotaExceededError') {
                this.clearPersistentCache();
                try {
                    const cache = { [key]: entry };
                    localStorage.setItem(this.persistentCacheKey, JSON.stringify(cache));
                } catch (retryError) {
                    console.error('Failed to cache even after clearing:', retryError);
                }
            }
        }
    }

    /**
     * Clear all cached data
     * @param {boolean} includePersistent - Whether to clear persistent cache too
     */
    clearCache(includePersistent = true) {
        this.memoryCache.clear();
        this.usageTracker.clear();
        
        if (includePersistent) {
            this.clearPersistentCache();
        }
        
        // Reset stats
        this.stats = {
            hits: 0,
            misses: 0,
            evictions: 0,
            compressionSavings: 0
        };
    }

    /**
     * Clear persistent cache
     */
    clearPersistentCache() {
        if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(this.persistentCacheKey);
        }
    }

    /**
     * Get cache statistics
     * @returns {Object} Cache statistics
     */
    getStatistics() {
        const hitRate = this.stats.hits + this.stats.misses > 0 ? 
            (this.stats.hits / (this.stats.hits + this.stats.misses)) * 100 : 0;

        return {
            ...this.stats,
            hitRate: Math.round(hitRate * 100) / 100,
            memoryCacheSize: this.memoryCache.size,
            maxCacheSize: this.maxCacheSize,
            cacheUtilization: Math.round((this.memoryCache.size / this.maxCacheSize) * 100)
        };
    }

    /**
     * Preload assets
     * @param {Array} urls - URLs to preload
     * @param {Object} options - Preload options
     * @returns {Promise<Array>} Results of preload operations
     */
    async preloadAssets(urls, options = {}) {
        const {
            maxConcurrent = 3,
            onProgress = null
        } = options;

        const results = [];
        const batches = [];
        
        // Split URLs into batches
        for (let i = 0; i < urls.length; i += maxConcurrent) {
            batches.push(urls.slice(i, i + maxConcurrent));
        }

        let completed = 0;
        
        for (const batch of batches) {
            const batchPromises = batch.map(async (url) => {
                try {
                    const result = await this.downloadAndCacheAsset(url);
                    completed++;
                    
                    if (onProgress) {
                        onProgress({
                            completed,
                            total: urls.length,
                            current: url,
                            success: true
                        });
                    }
                    
                    return { url, success: true, data: result };
                } catch (error) {
                    completed++;
                    
                    if (onProgress) {
                        onProgress({
                            completed,
                            total: urls.length,
                            current: url,
                            success: false,
                            error
                        });
                    }
                    
                    return { url, success: false, error: error.message };
                }
            });

            const batchResults = await Promise.all(batchPromises);
            results.push(...batchResults);
        }

        return results;
    }
}

export default SpriteAssetCache;