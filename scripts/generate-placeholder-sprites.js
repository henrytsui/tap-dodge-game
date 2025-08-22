#!/usr/bin/env node

/**
 * Placeholder Sprite Generator
 * Creates simple placeholder PNG sprites for local development
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create minimal valid PNG files with proper dimensions
async function createPlaceholderPNGs() {
    const workspaceRoot = path.resolve(path.dirname(__dirname));
    const outputDir = path.join(workspaceRoot, 'assets/spritesheets/external/kenney');
    
    console.log('🎨 Creating placeholder PNG sprites...\n');
    
    // Create roguelike characters placeholder (304x48 for 16x16 frames, 19x3 grid)
    const roguelikeWidth = 19 * 16; // 304 pixels
    const roguelikeHeight = 3 * 16;  // 48 pixels
    const roguelikePNG = createSimplePNG(roguelikeWidth, roguelikeHeight);
    
    // Create platformer characters placeholder (96x48 for 24x24 frames, 4x2 grid)
    const platformerWidth = 4 * 24;  // 96 pixels
    const platformerHeight = 2 * 24; // 48 pixels
    const platformerPNG = createSimplePNG(platformerWidth, platformerHeight);
    
    // Write files
    await fs.promises.writeFile(path.join(outputDir, 'roguelike-characters.png'), roguelikePNG);
    await fs.promises.writeFile(path.join(outputDir, 'characters.png'), platformerPNG);
    
    console.log(`  ✓ Created roguelike-characters.png (${roguelikeWidth}x${roguelikeHeight})`);
    console.log(`  ✓ Created characters.png (${platformerWidth}x${platformerHeight})`);
    console.log('\n✅ Placeholder sprites generated successfully!');
}

// Create a simple colored PNG with proper dimensions
function createSimplePNG(width, height) {
    // Create a minimal PNG with a simple pattern
    // This creates a basic PNG header for a grayscale image
    const header = Buffer.from([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
    ]);
    
    // IHDR chunk
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(width, 0);   // Width
    ihdrData.writeUInt32BE(height, 4);  // Height
    ihdrData[8] = 8;   // Bit depth
    ihdrData[9] = 2;   // Color type (RGB)
    ihdrData[10] = 0;  // Compression method
    ihdrData[11] = 0;  // Filter method
    ihdrData[12] = 0;  // Interlace method
    
    const ihdrCrc = crc32(Buffer.concat([Buffer.from('IHDR'), ihdrData]));
    const ihdr = Buffer.concat([
        Buffer.from([0x00, 0x00, 0x00, 0x0D]), // Length
        Buffer.from('IHDR'),
        ihdrData,
        Buffer.from([ihdrCrc >>> 24, (ihdrCrc >>> 16) & 0xFF, (ihdrCrc >>> 8) & 0xFF, ihdrCrc & 0xFF])
    ]);
    
    // Simple IDAT chunk with minimal data (creates a transparent image)
    const bytesPerPixel = 3; // RGB
    const bytesPerRow = width * bytesPerPixel + 1; // +1 for filter byte
    const totalDataBytes = height * bytesPerRow;
    
    // Create image data (simple gradient pattern)
    const imageData = Buffer.alloc(totalDataBytes);
    for (let y = 0; y < height; y++) {
        const rowStart = y * bytesPerRow;
        imageData[rowStart] = 0; // Filter byte (None)
        
        for (let x = 0; x < width; x++) {
            const pixelStart = rowStart + 1 + x * 3;
            // Create a simple pattern based on position
            const intensity = ((x + y) % 32) * 8;
            imageData[pixelStart] = Math.min(255, intensity);     // R
            imageData[pixelStart + 1] = Math.min(255, intensity * 0.8); // G
            imageData[pixelStart + 2] = Math.min(255, intensity * 0.6); // B
        }
    }
    
    // Compress the image data (simple deflate)
    const compressedData = deflateSimple(imageData);
    
    const idatCrc = crc32(Buffer.concat([Buffer.from('IDAT'), compressedData]));
    const idat = Buffer.concat([
        Buffer.from([(compressedData.length >>> 24) & 0xFF, (compressedData.length >>> 16) & 0xFF, 
                    (compressedData.length >>> 8) & 0xFF, compressedData.length & 0xFF]),
        Buffer.from('IDAT'),
        compressedData,
        Buffer.from([idatCrc >>> 24, (idatCrc >>> 16) & 0xFF, (idatCrc >>> 8) & 0xFF, idatCrc & 0xFF])
    ]);
    
    // IEND chunk
    const iendCrc = crc32(Buffer.from('IEND'));
    const iend = Buffer.concat([
        Buffer.from([0x00, 0x00, 0x00, 0x00]), // Length
        Buffer.from('IEND'),
        Buffer.from([iendCrc >>> 24, (iendCrc >>> 16) & 0xFF, (iendCrc >>> 8) & 0xFF, iendCrc & 0xFF])
    ]);
    
    return Buffer.concat([header, ihdr, idat, iend]);
}

// Simple CRC32 calculation
function crc32(buffer) {
    const crcTable = [];
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let j = 0; j < 8; j++) {
            c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        }
        crcTable[i] = c;
    }
    
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < buffer.length; i++) {
        crc = crcTable[(crc ^ buffer[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Simple deflate implementation (creates valid but uncompressed data)
function deflateSimple(data) {
    // Create uncompressed deflate blocks
    const chunks = [];
    const maxChunkSize = 65535;
    
    for (let i = 0; i < data.length; i += maxChunkSize) {
        const chunk = data.slice(i, Math.min(i + maxChunkSize, data.length));
        const isLast = i + maxChunkSize >= data.length;
        
        // Block header: BFINAL (1 bit) + BTYPE (2 bits, 00 = uncompressed)
        const blockHeader = Buffer.from([isLast ? 0x01 : 0x00]);
        
        // Length and complement
        const len = Buffer.alloc(4);
        len.writeUInt16LE(chunk.length, 0);
        len.writeUInt16LE(~chunk.length & 0xFFFF, 2);
        
        chunks.push(blockHeader, len, chunk);
    }
    
    // Add deflate header (minimal)
    const deflateHeader = Buffer.from([0x78, 0x01]); // Basic deflate header
    
    // Calculate Adler-32 checksum
    let a = 1, b = 0;
    for (let i = 0; i < data.length; i++) {
        a = (a + data[i]) % 65521;
        b = (b + a) % 65521;
    }
    const adler32 = Buffer.from([(b >>> 8) & 0xFF, b & 0xFF, (a >>> 8) & 0xFF, a & 0xFF]);
    
    return Buffer.concat([deflateHeader, ...chunks, adler32]);
}

// Main execution
if (import.meta.url === `file://${process.argv[1]}`) {
    await createPlaceholderPNGs();
}

export { createPlaceholderPNGs };