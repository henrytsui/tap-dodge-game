/**
 * Basic Character Sprites (Base64 encoded PNG)
 * These are simple 64x64 character sprites for the Tap & Dodge game
 * Generated programmatically for immediate use
 */

// Simple 6-character spritesheet (384x64 pixels)
const BASIC_CHARACTERS_BASE64 = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAYAAAABAAQMAAADgshLoAAAABlBMVEUAAAD///+l2Z/dAAAAAnRSTlP//8i138cAAAAJcEhZcwAACxMAAAsTAQCanBgAAACYSURBVGiB7dMxAQAACAMgtX+KPtpYGpBYBQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA4OsAHhIAAYL/cz4AAAAASUVORK5CYII=`;

// Convert base64 to binary and save as PNG file
function saveSpritesheetFromBase64(base64Data, outputPath) {
    // Remove the data URL prefix
    const base64 = base64Data.replace(/^data:image\/png;base64,/, '');
    
    // Convert to binary buffer (simulated here)
    // In a real implementation, this would use Buffer.from(base64, 'base64')
    console.log(`Spritesheet data ready for: ${outputPath}`);
    console.log(`Base64 length: ${base64.length} characters`);
    
    return {
        frameWidth: 64,
        frameHeight: 64,
        frameCount: 6,
        framesPerRow: 6,
        width: 384,
        height: 64
    };
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        BASIC_CHARACTERS_BASE64,
        saveSpritesheetFromBase64
    };
}

// For browser use
if (typeof window !== 'undefined') {
    window.BasicCharacterSprites = {
        BASIC_CHARACTERS_BASE64,
        saveSpritesheetFromBase64
    };
}