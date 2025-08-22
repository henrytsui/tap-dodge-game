#!/usr/bin/env node
/**
 * Simple Sprite Generator for Tap & Dodge Game
 * Creates basic character spritesheets for testing and demonstration
 * This can be replaced with downloaded assets later
 */

const fs = require('fs');
const { createCanvas } = require('canvas');

// Character designs for 64x64 sprites
const characterDesigns = [
    {
        name: 'knight',
        colors: { primary: '#C0C0C0', secondary: '#808080', accent: '#FFD700' },
        type: 'humanoid'
    },
    {
        name: 'wizard',
        colors: { primary: '#4B0082', secondary: '#9370DB', accent: '#FFA500' },
        type: 'humanoid'
    },
    {
        name: 'archer',
        colors: { primary: '#228B22', secondary: '#32CD32', accent: '#8B4513' },
        type: 'humanoid'
    },
    {
        name: 'robot',
        colors: { primary: '#708090', secondary: '#2F4F4F', accent: '#00FFFF' },
        type: 'mechanical'
    },
    {
        name: 'ninja',
        colors: { primary: '#2F2F2F', secondary: '#000000', accent: '#FF0000' },
        type: 'humanoid'
    },
    {
        name: 'mage',
        colors: { primary: '#8B008B', secondary: '#FF69B4', accent: '#FFFF00' },
        type: 'humanoid'
    }
];

function drawHumanoidCharacter(ctx, colors, frameWidth, frameHeight) {
    const centerX = frameWidth / 2;
    const centerY = frameHeight / 2;
    
    // Body
    ctx.fillStyle = colors.primary;
    ctx.fillRect(centerX - 8, centerY - 5, 16, 20);
    
    // Head
    ctx.fillStyle = colors.secondary;
    ctx.beginPath();
    ctx.arc(centerX, centerY - 15, 8, 0, Math.PI * 2);
    ctx.fill();
    
    // Arms
    ctx.fillStyle = colors.primary;
    ctx.fillRect(centerX - 15, centerY - 2, 6, 12);
    ctx.fillRect(centerX + 9, centerY - 2, 6, 12);
    
    // Legs
    ctx.fillRect(centerX - 6, centerY + 15, 5, 12);
    ctx.fillRect(centerX + 1, centerY + 15, 5, 12);
    
    // Accent details
    ctx.fillStyle = colors.accent;
    ctx.fillRect(centerX - 4, centerY - 3, 8, 3); // chest detail
    
    // Eyes
    ctx.fillStyle = '#000000';
    ctx.fillRect(centerX - 3, centerY - 17, 2, 2);
    ctx.fillRect(centerX + 1, centerY - 17, 2, 2);
}

function drawMechanicalCharacter(ctx, colors, frameWidth, frameHeight) {
    const centerX = frameWidth / 2;
    const centerY = frameHeight / 2;
    
    // Main body (rectangular)
    ctx.fillStyle = colors.primary;
    ctx.fillRect(centerX - 10, centerY - 8, 20, 25);
    
    // Head unit
    ctx.fillStyle = colors.secondary;
    ctx.fillRect(centerX - 8, centerY - 20, 16, 12);
    
    // Arms (mechanical)
    ctx.fillStyle = colors.primary;
    ctx.fillRect(centerX - 18, centerY - 5, 8, 15);
    ctx.fillRect(centerX + 10, centerY - 5, 8, 15);
    
    // Legs (mechanical)
    ctx.fillRect(centerX - 7, centerY + 17, 6, 15);
    ctx.fillRect(centerX + 1, centerY + 17, 6, 15);
    
    // Accent lights
    ctx.fillStyle = colors.accent;
    ctx.fillRect(centerX - 2, centerY - 16, 4, 2);
    ctx.fillRect(centerX - 6, centerY, 12, 2);
    
    // Optic sensors
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(centerX - 3, centerY - 14, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + 3, centerY - 14, 2, 0, Math.PI * 2);
    ctx.fill();
}

function generateSpritesheet(designs, outputPath) {
    const frameWidth = 64;
    const frameHeight = 64;
    const framesPerRow = 3;
    const rows = Math.ceil(designs.length / framesPerRow);
    
    const canvasWidth = framesPerRow * frameWidth;
    const canvasHeight = rows * frameHeight;
    
    const canvas = createCanvas(canvasWidth, canvasHeight);
    const ctx = canvas.getContext('2d');
    
    // Clear background
    ctx.fillStyle = 'transparent';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    
    designs.forEach((design, index) => {
        const col = index % framesPerRow;
        const row = Math.floor(index / framesPerRow);
        const x = col * frameWidth;
        const y = row * frameHeight;
        
        // Save context for this frame
        ctx.save();
        ctx.translate(x, y);
        
        // Draw character based on type
        if (design.type === 'mechanical') {
            drawMechanicalCharacter(ctx, design.colors, frameWidth, frameHeight);
        } else {
            drawHumanoidCharacter(ctx, design.colors, frameWidth, frameHeight);
        }
        
        ctx.restore();
    });
    
    // Save the spritesheet
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(outputPath, buffer);
    
    return {
        frameWidth,
        frameHeight,
        frameCount: designs.length,
        framesPerRow,
        canvasWidth,
        canvasHeight
    };
}

// Generate basic characters spritesheet
try {
    console.log('Generating basic character spritesheet...');
    const result = generateSpritesheet(
        characterDesigns.slice(0, 6), 
        'assets/spritesheets/characters/basic-characters.png'
    );
    console.log('Basic characters spritesheet generated successfully!');
    console.log(`Dimensions: ${result.canvasWidth}x${result.canvasHeight}`);
    console.log(`Frames: ${result.frameCount} (${result.frameWidth}x${result.frameHeight} each)`);
    
    // Generate metadata
    const metadata = {
        source: 'procedural-generator',
        license: 'CC0',
        author: 'Generated by Tap & Dodge Sprite Generator',
        version: '1.0.0',
        generated: new Date().toISOString(),
        ...result,
        characters: characterDesigns.slice(0, 6).map((design, index) => ({
            frame: index,
            name: design.name,
            colors: design.colors,
            type: design.type
        }))
    };
    
    fs.writeFileSync(
        'assets/metadata/basic-characters.json', 
        JSON.stringify(metadata, null, 2)
    );
    
    console.log('Metadata file generated: assets/metadata/basic-characters.json');
    
} catch (error) {
    console.error('Error generating spritesheet:', error.message);
    console.log('Note: This requires the "canvas" npm package. Continuing without generated sprites...');
}