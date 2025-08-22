#!/usr/bin/env node

/**
 * Asset Download and Migration Script
 * Downloads all external PNG assets and updates configurations to use local paths
 */

import { promises as fs } from 'fs';
import path from 'path';
import https from 'https';
import crypto from 'crypto';
import { createWriteStream, unlink } from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class AssetDownloadOrchestrator {
    constructor() {
        this.workspaceRoot = path.resolve(path.dirname(__dirname));
        this.downloadPlan = null;
        this.downloadLog = [];
        this.errors = [];
    }

    /**
     * Main entry point for asset migration
     */
    async migrateAllExternalAssets() {
        console.log('🚀 Starting Asset Migration Process...\n');
        
        try {
            // Phase 1: Analysis and Planning
            console.log('📋 Phase 1: Analyzing dependencies...');
            this.downloadPlan = await this.generateDownloadPlan();
            this.logDownloadPlan();

            // Phase 2: Directory Setup
            console.log('\n📁 Phase 2: Setting up directory structure...');
            await this.createDirectoryStructure();

            // Phase 3: Download Assets
            console.log('\n⬇️  Phase 3: Downloading assets...');
            await this.downloadAllAssets();

            // Phase 4: Update Configurations
            console.log('\n🔧 Phase 4: Updating configurations...');
            await this.updateAllConfigurations();

            // Phase 5: Generate Manifest
            console.log('\n📄 Phase 5: Creating resource manifest...');
            await this.generateResourceManifest();

            // Phase 6: Validation
            console.log('\n✅ Phase 6: Validating migration...');
            await this.validateMigration();

            console.log('\n🎉 Asset migration completed successfully!');
            this.logSummary();

        } catch (error) {
            console.error('\n❌ Migration failed:', error.message);
            console.error('Details:', error);
            process.exit(1);
        }
    }

    /**
     * Scan all files and generate comprehensive download plan
     */
    async generateDownloadPlan() {
        const dependencyDetector = new DependencyDetector(this.workspaceRoot);
        return await dependencyDetector.scanAllFiles();
    }

    /**
     * Create enhanced directory structure for downloaded assets
     */
    async createDirectoryStructure() {
        const directories = [
            'assets/spritesheets/external',
            'assets/spritesheets/external/kenney',
            'assets/spritesheets/external/other-sources',
            'assets/metadata/downloads'
        ];

        for (const dir of directories) {
            const fullPath = path.join(this.workspaceRoot, dir);
            await fs.mkdir(fullPath, { recursive: true });
            console.log(`  ✓ Created directory: ${dir}`);
        }
    }

    /**
     * Download all identified assets
     */
    async downloadAllAssets() {
        const downloadManager = new ResourceDownloadManager();
        
        for (const asset of this.downloadPlan.assets) {
            try {
                console.log(`  📥 Downloading: ${asset.filename}`);
                const result = await downloadManager.downloadAsset(
                    asset.url, 
                    asset.localPath,
                    { validateContent: true }
                );
                
                asset.downloadResult = result;
                this.downloadLog.push({
                    type: 'success',
                    asset: asset.filename,
                    size: result.size,
                    checksum: result.checksum
                });
                
                console.log(`    ✓ Downloaded ${result.size} bytes`);
            } catch (error) {
                console.error(`    ❌ Failed to download ${asset.filename}: ${error.message}`);
                this.errors.push({
                    type: 'download_failed',
                    asset: asset.filename,
                    error: error.message
                });
            }
        }
    }

    /**
     * Update all configuration files to use local paths
     */
    async updateAllConfigurations() {
        const configUpdater = new ConfigurationUpdater(this.workspaceRoot);
        
        // Create backup of original files
        await configUpdater.createBackups(this.downloadPlan.filesToUpdate);
        
        // Update sprite configurations
        for (const config of this.downloadPlan.configUpdates) {
            try {
                console.log(`  🔧 Updating: ${config.file}`);
                await configUpdater.updateFile(config);
                console.log(`    ✓ Updated ${config.updates.length} references`);
            } catch (error) {
                console.error(`    ❌ Failed to update ${config.file}: ${error.message}`);
                this.errors.push({
                    type: 'config_update_failed',
                    file: config.file,
                    error: error.message
                });
            }
        }
    }

    /**
     * Generate comprehensive resource manifest
     */
    async generateResourceManifest() {
        const manifest = {
            version: '1.0.0',
            generatedAt: new Date().toISOString(),
            migration: {
                totalAssets: this.downloadPlan.assets.length,
                successfulDownloads: this.downloadLog.filter(l => l.type === 'success').length,
                failedDownloads: this.errors.filter(e => e.type === 'download_failed').length
            },
            assets: this.downloadPlan.assets.map(asset => ({
                key: asset.key,
                originalUrl: asset.url,
                localPath: asset.localPath,
                filename: asset.filename,
                source: asset.source,
                fileSize: asset.downloadResult?.size || null,
                checksum: asset.downloadResult?.checksum || null,
                downloadedAt: new Date().toISOString(),
                metadata: asset.metadata
            })),
            downloadLog: this.downloadLog,
            errors: this.errors
        };

        const manifestPath = path.join(this.workspaceRoot, 'assets/metadata/downloads/asset-manifest.json');
        await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
        console.log(`  ✓ Created manifest: ${manifestPath}`);
    }

    /**
     * Validate that migration was successful
     */
    async validateMigration() {
        let validationErrors = [];
        
        // Check that all assets were downloaded
        for (const asset of this.downloadPlan.assets) {
            const localPath = path.join(this.workspaceRoot, asset.localPath);
            try {
                const stats = await fs.stat(localPath);
                if (stats.size === 0) {
                    validationErrors.push(`Asset file is empty: ${asset.localPath}`);
                }
            } catch (error) {
                validationErrors.push(`Asset file missing: ${asset.localPath}`);
            }
        }

        // Check that configuration files were updated
        for (const config of this.downloadPlan.configUpdates) {
            const filePath = path.join(this.workspaceRoot, config.file);
            try {
                const content = await fs.readFile(filePath, 'utf8');
                // Check that no external URLs remain in sprite configs
                const hasExternalUrls = /assetUrl:\s*['"](https?:\/\/[^'"]+)['"]/g.test(content);
                if (hasExternalUrls) {
                    validationErrors.push(`Configuration still contains external URLs: ${config.file}`);
                }
            } catch (error) {
                validationErrors.push(`Cannot validate configuration file: ${config.file}`);
            }
        }

        if (validationErrors.length > 0) {
            console.error('  ❌ Validation failed:');
            validationErrors.forEach(error => console.error(`    - ${error}`));
            throw new Error(`Migration validation failed with ${validationErrors.length} errors`);
        } else {
            console.log('  ✅ All validations passed');
        }
    }

    /**
     * Log the download plan
     */
    logDownloadPlan() {
        console.log(`\nDownload Plan Summary:`);
        console.log(`  📦 Total assets to download: ${this.downloadPlan.assets.length}`);
        console.log(`  📝 Configuration files to update: ${this.downloadPlan.configUpdates.length}`);
        
        console.log('\nAssets to download:');
        this.downloadPlan.assets.forEach(asset => {
            console.log(`  - ${asset.filename} (${asset.source})`);
            console.log(`    URL: ${asset.url}`);
            console.log(`    Local: ${asset.localPath}`);
        });
    }

    /**
     * Log final summary
     */
    logSummary() {
        const successful = this.downloadLog.filter(l => l.type === 'success').length;
        const failed = this.errors.filter(e => e.type === 'download_failed').length;
        
        console.log('\n📊 Migration Summary:');
        console.log(`  ✅ Successfully downloaded: ${successful} assets`);
        console.log(`  ❌ Failed downloads: ${failed} assets`);
        console.log(`  🔧 Configuration updates: ${this.downloadPlan.configUpdates.length} files`);
        
        if (this.errors.length > 0) {
            console.log('\n⚠️  Issues encountered:');
            this.errors.forEach(error => {
                console.log(`  - ${error.type}: ${error.asset || error.file} - ${error.error}`);
            });
        }
    }
}

/**
 * Dependency Detection and Analysis
 */
class DependencyDetector {
    constructor(workspaceRoot) {
        this.workspaceRoot = workspaceRoot;
    }

    /**
     * Scan all files for external dependencies
     */
    async scanAllFiles() {
        const assets = [];
        const configUpdates = [];
        const filesToUpdate = [];

        // Scan FreeSpriteConfigs.js for external asset URLs
        const spriteConfigsPath = 'src/utils/FreeSpriteConfigs.js';
        const configAnalysis = await this.analyzeSpriteConfigs(spriteConfigsPath);
        
        assets.push(...configAnalysis.assets);
        configUpdates.push(configAnalysis.configUpdate);
        filesToUpdate.push(spriteConfigsPath);

        return {
            assets,
            configUpdates,
            filesToUpdate
        };
    }

    /**
     * Analyze sprite configurations for external URLs
     */
    async analyzeSpriteConfigs(filePath) {
        const fullPath = path.join(this.workspaceRoot, filePath);
        const content = await fs.readFile(fullPath, 'utf8');
        
        const assets = [];
        const updates = [];

        // Extract asset URLs using regex
        const assetUrlPattern = /assetUrl:\s*['"](https?:\/\/[^'"]+)['"],?\s*$/gm;
        let match;
        
        while ((match = assetUrlPattern.exec(content)) !== null) {
            const url = match[1];
            const asset = this.createAssetInfo(url);
            assets.push(asset);
            
            // Create update instruction
            updates.push({
                originalText: match[0],
                newText: match[0].replace(/assetUrl:\s*['"]https?:\/\/[^'"]+['"]/, `path: "${asset.localPath}"`),
                type: 'url_to_path'
            });
        }

        // Also need to update source from "external" to "file"
        const sourceExternalPattern = /source:\s*['"](external)['"],?\s*$/gm;
        while ((match = sourceExternalPattern.exec(content)) !== null) {
            updates.push({
                originalText: match[0],
                newText: match[0].replace('external', 'file'),
                type: 'source_update'
            });
        }

        return {
            assets,
            configUpdate: {
                file: filePath,
                updates
            }
        };
    }

    /**
     * Create asset information from URL
     */
    createAssetInfo(url) {
        const urlObj = new URL(url);
        const filename = path.basename(urlObj.pathname);
        const source = this.determineAssetSource(urlObj.hostname);
        
        // Generate local path based on source
        let localPath;
        if (source === 'kenney') {
            localPath = `assets/spritesheets/external/kenney/${filename}`;
        } else {
            const domain = urlObj.hostname.replace(/\./g, '-');
            localPath = `assets/spritesheets/external/other-sources/${domain}-${filename}`;
        }

        return {
            url,
            filename,
            localPath,
            source,
            key: this.generateAssetKey(filename),
            metadata: {
                originalDomain: urlObj.hostname,
                originalPath: urlObj.pathname,
                fileExtension: path.extname(filename)
            }
        };
    }

    /**
     * Determine asset source from hostname
     */
    determineAssetSource(hostname) {
        if (hostname.includes('kenney.nl')) {
            return 'kenney';
        }
        return 'external';
    }

    /**
     * Generate unique key for asset
     */
    generateAssetKey(filename) {
        return path.basename(filename, path.extname(filename));
    }
}

/**
 * Resource Download Management
 */
class ResourceDownloadManager {
    constructor() {
        this.retryAttempts = 3;
        this.retryDelay = 1000; // ms
    }

    /**
     * Download a single asset with retry mechanism
     */
    async downloadAsset(url, localPath, options = {}) {
        const fullLocalPath = path.join(path.resolve(path.dirname(__dirname)), localPath);
        
        for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
            try {
                const result = await this.performDownload(url, fullLocalPath);
                
                if (options.validateContent) {
                    await this.validateDownloadedContent(fullLocalPath);
                }
                
                return result;
            } catch (error) {
                if (attempt === this.retryAttempts) {
                    throw new Error(`Failed after ${this.retryAttempts} attempts: ${error.message}`);
                }
                
                console.log(`    ⚠️  Attempt ${attempt} failed, retrying in ${this.retryDelay}ms...`);
                await this.sleep(this.retryDelay * attempt); // Exponential backoff
            }
        }
    }

    /**
     * Perform the actual download
     */
    async performDownload(url, localPath) {
        return new Promise((resolve, reject) => {
            const file = createWriteStream(localPath);
            
            https.get(url, (response) => {
                if (response.statusCode !== 200) {
                    reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
                    return;
                }
                
                let downloadedBytes = 0;
                const hash = crypto.createHash('sha256');
                
                response.on('data', (chunk) => {
                    downloadedBytes += chunk.length;
                    hash.update(chunk);
                });
                
                response.pipe(file);
                
                file.on('finish', () => {
                    file.close();
                    resolve({
                        size: downloadedBytes,
                        checksum: hash.digest('hex')
                    });
                });
                
                file.on('error', (error) => {
                    unlink(localPath, () => {}); // Delete partial file
                    reject(error);
                });
            }).on('error', (error) => {
                reject(error);
            });
        });
    }

    /**
     * Validate downloaded content
     */
    async validateDownloadedContent(filePath) {
        const stats = await fs.stat(filePath);
        
        if (stats.size === 0) {
            throw new Error('Downloaded file is empty');
        }
        
        if (stats.size < 100) { // Minimum reasonable size for an image
            throw new Error('Downloaded file is too small to be a valid image');
        }
        
        // Basic PNG validation
        if (filePath.endsWith('.png')) {
            const buffer = await fs.readFile(filePath);
            if (!buffer.toString('hex', 0, 8).startsWith('89504e47')) {
                throw new Error('Downloaded file is not a valid PNG');
            }
        }
    }

    /**
     * Sleep utility for retry delays
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

/**
 * Configuration File Updates
 */
class ConfigurationUpdater {
    constructor(workspaceRoot) {
        this.workspaceRoot = workspaceRoot;
        this.backupDir = path.join(workspaceRoot, 'backup-before-migration');
    }

    /**
     * Create backups of files before modification
     */
    async createBackups(filePaths) {
        await fs.mkdir(this.backupDir, { recursive: true });
        
        for (const filePath of filePaths) {
            const sourcePath = path.join(this.workspaceRoot, filePath);
            const backupPath = path.join(this.backupDir, filePath);
            
            // Create backup directory structure
            await fs.mkdir(path.dirname(backupPath), { recursive: true });
            
            // Copy file
            await fs.copyFile(sourcePath, backupPath);
            console.log(`  💾 Backed up: ${filePath}`);
        }
    }

    /**
     * Update a single configuration file
     */
    async updateFile(configUpdate) {
        const filePath = path.join(this.workspaceRoot, configUpdate.file);
        let content = await fs.readFile(filePath, 'utf8');
        
        // Apply all updates
        for (const update of configUpdate.updates) {
            content = content.replace(update.originalText, update.newText);
        }
        
        await fs.writeFile(filePath, content, 'utf8');
    }
}

// Main execution
if (import.meta.url === `file://${process.argv[1]}`) {
    const orchestrator = new AssetDownloadOrchestrator();
    orchestrator.migrateAllExternalAssets().catch(console.error);
}

export { AssetDownloadOrchestrator, DependencyDetector, ResourceDownloadManager, ConfigurationUpdater };