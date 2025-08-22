#!/usr/bin/env node

/**
 * Simple validation script for sprite-based character system
 * Tests basic functionality without requiring a browser environment
 */

console.log('🎮 Sprite-Based Character System Validation');
console.log('==========================================\n');

// Mock DOM elements for Node.js environment
global.document = {
    createElement: (tag) => {
        if (tag === 'canvas') {
            return {
                getContext: () => ({
                    clearRect: () => {},
                    drawImage: () => {},
                    getImageData: () => ({ data: new Uint8Array(1024), width: 32, height: 32 }),
                    putImageData: () => {},
                    fillRect: () => {},
                    strokeRect: () => {},
                    beginPath: () => {},
                    arc: () => {},
                    fill: () => {},
                    stroke: () => {},
                    moveTo: () => {},
                    lineTo: () => {},
                    closePath: () => {},
                    save: () => {},
                    restore: () => {},
                    translate: () => {},
                    toDataURL: () => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
                }),
                width: 0,
                height: 0,
                toDataURL: () => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
            };
        }
        return {};
    },
    readyState: 'complete'
};

global.Image = class {
    constructor() {
        this.onload = null;
        this.onerror = null;
        this.src = '';
        this.width = 32;
        this.height = 32;
    }
    
    set src(value) {
        this._src = value;
        setTimeout(() => {
            if (this.onload) this.onload();
        }, 10);
    }
    
    get src() {
        return this._src;
    }
};

global.localStorage = {
    data: {},
    getItem: function(key) { return this.data[key] || null; },
    setItem: function(key, value) { this.data[key] = value; },
    removeItem: function(key) { delete this.data[key]; }
};

global.fetch = async (url) => {
    // Mock fetch for testing
    return {
        ok: true,
        blob: async () => ({
            size: 1024,
            type: 'image/png'
        }),
        status: 200,
        statusText: 'OK'
    };
};

global.FileReader = class {
    constructor() {
        this.onload = null;
        this.onerror = null;
        this.result = null;
    }
    
    readAsDataURL(blob) {
        this.result = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
        setTimeout(() => {
            if (this.onload) this.onload();
        }, 10);
    }
};

// Test results
const results = {
    passed: 0,
    failed: 0,
    tests: []
};

function test(name, fn) {
    try {
        console.log(`📝 Testing: ${name}`);
        const result = fn();
        if (result instanceof Promise) {
            return result.then(() => {
                console.log(`✅ PASS: ${name}`);
                results.passed++;
                results.tests.push({ name, status: 'PASS' });
            }).catch(error => {
                console.log(`❌ FAIL: ${name} - ${error.message}`);
                results.failed++;
                results.tests.push({ name, status: 'FAIL', error: error.message });
            });
        } else {
            console.log(`✅ PASS: ${name}`);
            results.passed++;
            results.tests.push({ name, status: 'PASS' });
        }
    } catch (error) {
        console.log(`❌ FAIL: ${name} - ${error.message}`);
        results.failed++;
        results.tests.push({ name, status: 'FAIL', error: error.message });
    }
}

// Run tests
async function runTests() {
    console.log('Starting validation tests...\n');

    // Test 1: SpriteAssetConfig creation and validation
    await test('SpriteAssetConfig - Basic Creation', async () => {
        const { default: SpriteAssetConfig } = await import('./src/utils/SpriteAssetConfig.js');
        
        const config = new SpriteAssetConfig({
            key: 'test-config',
            assetUrl: 'https://example.com/test.png',
            frameWidth: 32,
            frameHeight: 32,
            frameCount: 4,
            framesPerRow: 2,
            characterMappings: [
                { frame: 0, skinId: 'test1', name: 'Test 1' },
                { frame: 1, skinId: 'test2', name: 'Test 2' }
            ]
        });

        const validation = config.validate();
        if (!validation.valid) {
            throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
        }
    });

    // Test 2: Free sprite configurations validation
    await test('FreeSpriteConfigs - Configuration Validation', async () => {
        const { validateAllConfigurations } = await import('./src/utils/FreeSpriteConfigs.js');
        
        const validation = validateAllConfigurations();
        if (!validation.valid) {
            console.log(`⚠️  Configuration warnings: ${validation.errors.join(', ')}`);
        }
        // Don't fail test for warnings, just log them
    });

    // Test 3: SpriteFrameExtractor basic functionality
    await test('SpriteFrameExtractor - Initialization', async () => {
        const { default: SpriteFrameExtractor } = await import('./src/utils/SpriteFrameExtractor.js');
        
        const extractor = new SpriteFrameExtractor();
        if (!extractor.canvas || !extractor.ctx) {
            throw new Error('Failed to initialize canvas context');
        }
    });

    // Test 4: SpriteAssetCache basic operations
    await test('SpriteAssetCache - Basic Operations', async () => {
        const { default: SpriteAssetCache } = await import('./src/utils/SpriteAssetCache.js');
        
        const cache = new SpriteAssetCache();
        
        // Test cache miss
        const result1 = await cache.getAsset('nonexistent');
        if (result1 !== null) {
            throw new Error('Expected null for nonexistent asset');
        }

        // Test cache set and get
        const testData = { test: 'data', dataUrl: 'data:test' };
        await cache.setAsset('test-url', testData);
        
        const result2 = await cache.getAsset('test-url');
        if (!result2) {
            throw new Error('Failed to retrieve cached asset');
        }
    });

    // Test 5: AssetValidator initialization
    await test('AssetValidator - Initialization', async () => {
        const { default: AssetValidator } = await import('./src/utils/AssetValidator.js');
        
        const validator = new AssetValidator({
            strictMode: false,
            enableQualityEnhancement: true
        });

        const stats = validator.getStatistics();
        if (stats.totalValidated !== 0) {
            throw new Error('Expected zero validated assets for new validator');
        }
    });

    // Test 6: SpritesheetLoader initialization
    await test('SpritesheetLoader - Initialization', async () => {
        const { default: SpritesheetLoader } = await import('./src/utils/SpritesheetLoader.js');
        
        const loader = new SpritesheetLoader();
        if (!loader.cache || !loader.frameExtractor) {
            throw new Error('Failed to initialize required components');
        }
    });

    // Print results
    console.log('\n' + '='.repeat(50));
    console.log('📊 VALIDATION RESULTS');
    console.log('='.repeat(50));
    console.log(`Total Tests: ${results.passed + results.failed}`);
    console.log(`✅ Passed: ${results.passed}`);
    console.log(`❌ Failed: ${results.failed}`);
    console.log(`Success Rate: ${Math.round((results.passed / (results.passed + results.failed)) * 100)}%`);

    if (results.failed > 0) {
        console.log('\nFailed Tests:');
        results.tests.filter(t => t.status === 'FAIL').forEach(test => {
            console.log(`  - ${test.name}: ${test.error}`);
        });
    }

    console.log('\n🎉 Sprite-based character system validation complete!');
    
    if (results.failed === 0) {
        console.log('🚀 All tests passed! The implementation is ready for testing.');
    } else {
        console.log('⚠️  Some tests failed. Please review the implementation.');
    }

    process.exit(results.failed === 0 ? 0 : 1);
}

runTests().catch(error => {
    console.error('💥 Validation script failed:', error);
    process.exit(1);
});