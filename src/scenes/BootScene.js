// Enhanced Boot scene to load assets and initialize the game
import SpritesheetLoader from "../utils/SpritesheetLoader.js";
import SkinManager from "../utils/skins.js";
import WebGLTextureManager from "../utils/WebGLTextureManager.js";

class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
    this.spritesheetLoader = null;
    this.webglTextureManager = null;
  }

  preload() {
    console.log("BootScene preload - Initializing enhanced spritesheet system");

    // Initialize the spritesheet loader and WebGL texture manager
    this.webglTextureManager = new WebGLTextureManager(this);
    this.spritesheetLoader = new SpritesheetLoader(this);

    // Configure the default character spritesheet
    this.spritesheetLoader.registerConfiguration({
      key: "characters",
      source: "procedural",
      frameWidth: 64,
      frameHeight: 64,
      frameCount: 5,
      framesPerRow: 5,
      spacing: 0,
      margin: 0,
      fallback: "procedural",
    });

    // Register the spritesheet with SkinManager
    SkinManager.registerSpritesheet("characters", {
      key: "characters",
      frameWidth: 64,
      frameHeight: 64,
      frameCount: 5,
    });

    // Load all registered spritesheets
    this.loadSpritesheets();
  }

  /**
   * Load all spritesheets asynchronously
   */
  async loadSpritesheets() {
    try {
      console.log("Loading spritesheets...");
      const results = await this.spritesheetLoader.loadAll();

      // Log loading results
      const successful = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.filter((r) => r.status === "rejected").length;

      console.log(`Spritesheet loading complete: ${successful} successful, ${failed} failed`);

      // Proceed to create phase
      this.create();
    } catch (error) {
      console.error("Error loading spritesheets:", error);
      // Fallback to basic initialization
      this.createFallbackSpritesheet();
      this.create();
    }
  }

  /**
   * Create fallback spritesheet if loading fails
   */
  createFallbackSpritesheet() {
    console.log("Creating WebGL-safe fallback spritesheet");
    
    try {
      const canvas = this.createBasicCharacterCanvas(40, 40, 5);
      const success = this.webglTextureManager.createSafeTexture("characters-fallback", canvas);
      
      if (success) {
        this.load.spritesheet("characters", "characters-fallback", {
          frameWidth: 40,
          frameHeight: 40,
          endFrame: 4,
        });
        console.log("✓ WebGL-safe fallback spritesheet created");
      } else {
        console.error("Failed to create WebGL-safe fallback spritesheet");
        this.createEmergencyFallback();
      }
    } catch (error) {
      console.error("Error creating fallback spritesheet:", error);
      this.createEmergencyFallback();
    }
  }

  create() {
    console.log("BootScene create - Switching to GameScene");

    // Validate that spritesheets are loaded
    if (!this.textures.exists("characters") && !this.spritesheetLoader?.isLoaded("characters")) {
      console.warn("Characters spritesheet not loaded, using fallback");
      this.createFallbackSpritesheet();
    }

    // Initialize skin system
    this.initializeSkinSystem();

    // Switch to the GameScene
    this.scene.start("GameScene");
  }

  /**
   * Initialize the skin system with loaded spritesheets
   */
  initializeSkinSystem() {
    // Update skin manager with loaded spritesheet info
    const config = this.spritesheetLoader?.getConfiguration("characters");
    if (config) {
      SkinManager.registerSpritesheet("characters", config);
      console.log("Skin system initialized with enhanced spritesheets");
    } else {
      console.log("Skin system initialized with basic spritesheets");
    }
  }

  /**
   * Create emergency fallback when all else fails
   */
  createEmergencyFallback() {
    console.warn("Using emergency texture fallback");
    const emergencyCanvas = this.webglTextureManager.createEmergencyCanvas(40, 40);
    const success = this.webglTextureManager.createSafeTexture("characters-fallback", emergencyCanvas);
    
    if (success) {
      this.load.spritesheet("characters", "characters-fallback", {
        frameWidth: 40,
        frameHeight: 40,
        endFrame: 0, // Single frame for emergency
      });
    }
  }

  /**
   * Create basic character canvas (WebGL-compatible)
   * @param {number} frameWidth - Width of each frame
   * @param {number} frameHeight - Height of each frame
   * @param {number} frameCount - Number of frames
   * @returns {HTMLCanvasElement} Canvas element
   */
  createBasicCharacterCanvas(frameWidth, frameHeight, frameCount) {
    const canvas = document.createElement("canvas");
    canvas.width = frameWidth * frameCount;
    canvas.height = frameHeight;
    const ctx = canvas.getContext("2d");

    // Draw each frame using simple shapes
    for (let i = 0; i < frameCount; i++) {
      const x = i * frameWidth;

      switch (i) {
        case 0: // Circle
          ctx.beginPath();
          ctx.arc(x + frameWidth / 2, frameHeight / 2, frameWidth / 2 - 2, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 2;
          ctx.stroke();
          break;
        case 1: // Square
          ctx.fillStyle = "#00ff00";
          ctx.fillRect(x + 2, 2, frameWidth - 4, frameHeight - 4);
          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, 2, frameWidth - 4, frameHeight - 4);
          break;
        case 2: // Triangle
          ctx.beginPath();
          ctx.moveTo(x + frameWidth / 2, 2);
          ctx.lineTo(x + 2, frameHeight - 2);
          ctx.lineTo(x + frameWidth - 2, frameHeight - 2);
          ctx.closePath();
          ctx.fillStyle = "#0000ff";
          ctx.fill();
          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 2;
          ctx.stroke();
          break;
        case 3: // Diamond
          ctx.beginPath();
          ctx.moveTo(x + frameWidth / 2, 2);
          ctx.lineTo(x + 2, frameHeight / 2);
          ctx.lineTo(x + frameWidth / 2, frameHeight - 2);
          ctx.lineTo(x + frameWidth - 2, frameHeight / 2);
          ctx.closePath();
          ctx.fillStyle = "#ff00ff";
          ctx.fill();
          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 2;
          ctx.stroke();
          break;
        case 4: // Basic Chameleon
          ctx.fillStyle = "#00cc00";
          ctx.beginPath();
          ctx.ellipse(x + frameWidth / 2, frameHeight / 2, frameWidth / 3, frameHeight / 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 2;
          ctx.stroke();
          break;
      }
    }

    return canvas;
  }

  /**
   * Get spritesheet loader instance
   * @returns {SpritesheetLoader} Spritesheet loader instance
   */
  getSpritesheetLoader() {
    return this.spritesheetLoader;
  }

  /**
   * Get WebGL texture manager instance
   * @returns {WebGLTextureManager} WebGL texture manager instance
   */
  getWebGLTextureManager() {
    return this.webglTextureManager;
  }
}

export default BootScene;
