import SkinManager from "../utils/skins.js";
import SoundManager from "../utils/sound.js";
import StorageUtil from "../utils/storage.js";
import AnimationController from "../utils/AnimationController.js";

// Main game scene with player and obstacles
class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: "GameScene" });
    this.animationController = null;
    this.lastSkinFrame = null;
  }

  create() {
    console.log("GameScene created");

    // Create a sprite using the characters spritesheet
    // Use the current skin's frame
    const currentSkinFrame = SkinManager.getCurrentSkinFrame();
    this.player = this.add.sprite(0, 0, 'characters', currentSkinFrame);
    this.player.setOrigin(0.5, 0.5); // Set origin to center

    // Position the player sprite
    const { width, height } = this.scale;
    console.log("Screen size:", width, height);
    this.player.x = width / 2;
    this.player.y = height - 100; // Position at bottom of screen
    
    // Set display size based on spritesheet configuration
    const spritesheetConfig = SkinManager.getSpritesheetConfig('characters');
    const displaySize = spritesheetConfig ? Math.max(spritesheetConfig.frameWidth, spritesheetConfig.frameHeight) : 40;
    this.player.displayWidth = displaySize;
    this.player.displayHeight = displaySize;
    this.player.setScale(1); // Ensure proper scaling

    // Initialize animation controller with current skin configuration
    this.animationController = new AnimationController(this, this.player);
    this.lastSkinFrame = currentSkinFrame;

    // Add a visual indicator showing where the player is
    this.playerIndicator = this.add.graphics();
    this.playerIndicator.lineStyle(3, 0xffff00, 1); // Yellow, opaque
    this.playerIndicator.strokeCircle(width / 2, height - 100, 30);

    // Add left/right indicators to show tap zones
    this.leftZone = this.add.graphics();
    this.leftZone.fillStyle(0x00ff00, 0.1); // Green, very transparent
    this.leftZone.fillRect(0, 0, width / 2, height);

    this.rightZone = this.add.graphics();
    this.rightZone.fillStyle(0x0000ff, 0.1); // Blue, very transparent
    this.rightZone.fillRect(width / 2, 0, width / 2, height);

    // Add labels for the tap zones
    this.leftLabel = this.add.text(50, height / 2, "LEFT\nTap to move\nLEFT", {
      fontSize: "20px",
      fill: "#00ff00",
      align: "center",
    });
    this.leftLabel.setOrigin(0.5);

    this.rightLabel = this.add.text(width - 50, height / 2, "RIGHT\nTap to move\nRIGHT", {
      fontSize: "20px",
      fill: "#0088ff",
      align: "center",
    });
    this.rightLabel.setOrigin(0.5);

    // Initialize game state
    this.score = 0;
    this.gameOver = false;
    this.highScore = StorageUtil.getHighScore();

    // Unlock skins based on score
    this.unlockSkins();

    // Create score text
    this.scoreText = this.add.text(16, 16, "Score: 0", {
      fontSize: "32px",
      fill: "#fff",
    });

    this.highScoreText = this.add.text(16, 56, `High Score: ${this.highScore}`, {
      fontSize: "32px",
      fill: "#fff",
    });

    // Add welcome text
    this.welcomeText = this.add.text(this.scale.width / 2, this.scale.height / 2 - 50, "TAP & DODGE", {
      fontSize: "48px",
      fill: "#ffff00", // Yellow for better visibility
      align: "center",
      backgroundColor: "rgba(0, 0, 0, 0.7)", // Dark background
    });
    this.welcomeText.setOrigin(0.5);

    this.startText = this.add.text(this.scale.width / 2, this.scale.height / 2 + 50, "Tap anywhere or press ENTER to start", {
      fontSize: "32px",
      fill: "#00ff00", // Green for better visibility
      align: "center",
    });
    this.startText.setOrigin(0.5);

    // Add instructions that will be shown during gameplay
    this.gameInstructionsText = this.add.text(
      this.scale.width / 2,
      this.scale.height - 30,
      "HOW TO PLAY: Tap LEFT/RIGHT or use LEFT/RIGHT arrow keys to move | Dodge obstacles falling from the TOP",
      {
        fontSize: "14px",
        fill: "#ffff00", // Yellow for better visibility
        align: "center",
        backgroundColor: "rgba(0, 0, 0, 0.5)", // Semi-transparent background
      }
    );
    this.gameInstructionsText.setOrigin(0.5);
    // Hide instructions until game starts
    this.gameInstructionsText.setVisible(false);

    // Initialize obstacles array
    this.obstacles = [];

    // Add input detection for start
    this.input.once("pointerdown", () => {
      this.startGame();
    });
    
    // Also start with Enter key
    this.input.keyboard.once("keydown-ENTER", () => {
      this.startGame();
    });
  }

  startGame() {
    // Remove welcome text and visual guides
    this.welcomeText.destroy();
    this.startText.destroy();
    this.playerIndicator.destroy();
    this.leftZone.destroy();
    this.rightZone.destroy();
    this.leftLabel.destroy();
    this.rightLabel.destroy();

    // Show game instructions
    this.gameInstructionsText.setVisible(true);

    // Spawn obstacles from top
    this.spawnObstacle();
    this.spawnObstacle();

    // Add input detection for left/right tap
    this.input.on("pointerdown", (pointer) => {
      if (this.gameOver) return;

      const { width } = this.scale;
      if (pointer.x < width / 2) {
        this.handleTap("left");
      } else {
        this.handleTap("right");
      }
    });
    
    // Add keyboard input detection for left/right arrow keys
    this.input.keyboard.on("keydown-LEFT", () => {
      if (this.gameOver) return;
      this.handleTap("left");
    });
    
    this.input.keyboard.on("keydown-RIGHT", () => {
      if (this.gameOver) return;
      this.handleTap("right");
    });
  }

  unlockSkins() {
    // Use enhanced SkinManager to check and unlock skins based on score
    const newlyUnlocked = SkinManager.updateUnlocks(this.score);
    
    // Play unlock animation for each newly unlocked skin
    newlyUnlocked.forEach(skinId => {
      console.log(`🎉 Unlocked new skin: ${skinId}`);
      
      // If the newly unlocked skin is for the current character type,
      // play unlock animation
      if (this.animationController) {
        const skinConfig = SkinManager.getSkinById(skinId);
        this.animationController.playUnlock(skinConfig);
      }
    });
    
    return newlyUnlocked;
  }

  handleTap(side) {
    // Play tap sound
    SoundManager.playTapSound();

    // Store previous position for dust effect
    const previousX = this.player.x;
    const previousY = this.player.y;

    // Move player based on tap (now horizontal movement)
    const moveDistance = 50;
    if (side === "left") {
      this.player.x = Math.max(30, this.player.x - moveDistance); // Keep within left boundary
    } else {
      this.player.x = Math.min(this.scale.width - 30, this.player.x + moveDistance); // Keep within right boundary
    }

    // Update player sprite frame based on current skin
    const skinFrame = SkinManager.getCurrentSkinFrame();
    this.player.setFrame(skinFrame);
    
    // Play movement animation with current skin configuration
    if (this.animationController) {
      const currentSkin = SkinManager.getCurrentSkin();
      this.animationController.playMovement(side, currentSkin);
    }

    // Create enhanced dust particles with skin-based colors
    this.createDustEffect(previousX, previousY, this.player.x - previousX);

    // Increase score for each tap
    this.score++;
    this.scoreText.setText(`Score: ${this.score}`);

    // Play score sound
    SoundManager.playScoreSound();
  }

  /**
   * Create enhanced dust particle effect
   * @param {number} startX - Starting X position
   * @param {number} startY - Starting Y position  
   * @param {number} moveDirection - Direction of movement (positive = right, negative = left)
   */
  createDustEffect(startX, startY, moveDirection) {
    const currentSkin = SkinManager.getCurrentSkin();
    const visual = currentSkin?.visual || {};
    
    const particleCount = 8;
    const baseColor = visual.primaryColor ? 
      Phaser.Display.Color.HexStringToColor(visual.primaryColor).color : 
      0xFFFFFF;
    
    for (let i = 0; i < particleCount; i++) {
      const particle = this.add.graphics();
      
      // Use skin colors for particles
      const particleColor = visual.trailEffect ? 
        Phaser.Display.Color.RandomRGB(baseColor).color : 
        baseColor;
      
      particle.fillStyle(particleColor, 0.7);
      particle.fillCircle(startX, startY + Phaser.Math.Between(-10, 10), Phaser.Math.Between(2, 5));
      
      // Animate particles in the opposite direction of movement
      const oppositeDirection = moveDirection > 0 ? -1 : 1;
      const distance = Phaser.Math.Between(20, 50);
      
      this.tweens.add({
        targets: particle,
        x: startX + (oppositeDirection * distance),
        y: startY + Phaser.Math.Between(-20, 20),
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: visual.trailEffect ? 400 : 300,
        onComplete: () => {
          particle.destroy();
        }
      });
    }
  }

  spawnObstacle() {
    if (this.gameOver) return;

    const { width, height } = this.scale;
    const obstacle = this.add.graphics();

    // Random color for obstacle with black border for visibility
    const color = Phaser.Display.Color.RandomRGB().color;
    obstacle.fillStyle(color, 1);
    obstacle.lineStyle(2, 0x000000, 1); // Black border

    // Make obstacles larger for better visibility
    const obstacleSize = 50;
    obstacle.fillRect(0, 0, obstacleSize, obstacleSize);
    obstacle.strokeRect(0, 0, obstacleSize, obstacleSize);

    // Position obstacle at top with random x position
    obstacle.x = Phaser.Math.Between(0, width - obstacleSize);
    obstacle.y = -obstacleSize;

    // Add to obstacles array
    this.obstacles.push(obstacle);

    // Calculate duration based on difficulty
    const baseDuration = 3000;
    const difficultyFactor = Math.max(0.5, 1 - this.score * 0.01);
    const duration = baseDuration * difficultyFactor;

    // Tween to move obstacle down the screen
    const targetY = height;
    this.tweens.add({
      targets: obstacle,
      y: targetY,
      duration: duration,
      onUpdate: () => {
        // Check for collision with player
        // Skip if game is already over
        if (this.gameOver) return;
        
        // Use sprite bounds for collision detection
        const playerBounds = this.player.getBounds();
        const obstacleBounds = new Phaser.Geom.Rectangle(obstacle.x, obstacle.y, 50, 50);

        if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, obstacleBounds)) {
          this.gameOverSequence(obstacle);
        }
        
        // Check for near miss (impact animation)
        const distance = Phaser.Math.Distance.Between(
          this.player.x, this.player.y, 
          obstacle.x + 25, obstacle.y + 25
        );
        
        // If obstacle is close but not colliding, play impact animation
        if (distance < 80 && distance > 40 && this.animationController && !obstacle.nearMissTriggered) {
          const currentSkin = SkinManager.getCurrentSkin();
          this.animationController.playImpact(currentSkin);
          obstacle.nearMissTriggered = true; // Prevent multiple triggers per obstacle
        }
      },
      onComplete: () => {
        obstacle.destroy();
        this.obstacles = this.obstacles.filter((obs) => obs !== obstacle);

        // Increase score when obstacle passes (only if game is not over)
        if (!this.gameOver) {
          this.score++;
          this.scoreText.setText(`Score: ${this.score}`);

          // Check for skin unlocks
          this.unlockSkins();
        }
      },
    });

    // Schedule next obstacle spawn
    this.time.delayedCall(Phaser.Math.Between(500, 1500), () => {
      if (!this.gameOver) {
        this.spawnObstacle();
      }
    });
  }

  gameOverSequence(hittingObstacle) {
    // Prevent multiple calls to gameOverSequence
    if (this.gameOver) return;
    
    this.gameOver = true;

    // Hide game instructions
    this.gameInstructionsText.setVisible(false);

    // Remove the input listener to prevent multiple game over calls
    this.input.off("pointerdown");
    // Also remove keyboard listeners
    this.input.keyboard.off("keydown-LEFT");
    this.input.keyboard.off("keydown-RIGHT");

    // Play game over sound
    SoundManager.playGameOverSound();

    // Update high score if needed
    if (this.score > this.highScore) {
      this.highScore = this.score;
      StorageUtil.setHighScore(this.highScore);
      this.highScoreText.setText(`High Score: ${this.highScore}`);
    }

    // Freeze all obstacles in place
    this.obstacles.forEach(obstacle => {
      // Stop any active tweens on the obstacle
      this.tweens.killTweensOf(obstacle);
    });

    // Highlight the hitting obstacle
    if (hittingObstacle) {
      // Make the hitting obstacle pulse red to highlight it
      this.tweens.add({
        targets: hittingObstacle,
        scaleX: 1.2,
        scaleY: 1.2,
        duration: 200,
        yoyo: true,
        repeat: 2,
        onComplete: () => {
          // Return to normal size
          hittingObstacle.setScale(1);
        }
      });
      
      // Add a red glow effect
      const glow = this.add.graphics();
      glow.fillStyle(0xff0000, 0.3);
      glow.lineStyle(4, 0xff0000, 1);
      glow.strokeRect(hittingObstacle.x, hittingObstacle.y, 50, 50);
      // Make sure the glow is visible
      glow.setDepth(1000);
    }

    // Display game over text
    const { width, height } = this.scale;
    const gameOverText = this.add.text(width / 2, height / 2 - 50, "Game Over", {
      fontSize: "64px",
      fill: "#ff0000",
      backgroundColor: "rgba(0, 0, 0, 0.7)",
    });
    gameOverText.setOrigin(0.5);
    gameOverText.setDepth(1000); // Ensure it's visible

    // Display final score
    const scoreText = this.add.text(width / 2, height / 2 + 20, `Score: ${this.score}`, {
      fontSize: "32px",
      fill: "#ffffff",
    });
    scoreText.setOrigin(0.5);
    scoreText.setDepth(1000); // Ensure it's visible

    // Display explanation of what went wrong
    const explanationText = this.add.text(
      width / 2,
      height / 2 + 70,
      "Remember: Tap LEFT/RIGHT to move your character and dodge obstacles!",
      {
        fontSize: "18px",
        fill: "#ffff00",
        align: "center",
        backgroundColor: "rgba(0, 0, 0, 0.7)",
      }
    );
    explanationText.setOrigin(0.5);
    explanationText.setDepth(1000); // Ensure it's visible

    // Display restart instruction
    const restartText = this.add.text(width / 2, height / 2 + 130, "Tap to Restart or Press ENTER/SPACE", {
      fontSize: "32px",
      fill: "#00ff00",
    });
    restartText.setOrigin(0.5);
    restartText.setDepth(1000); // Ensure it's visible

    // Add restart input
    this.input.once("pointerdown", () => {
      this.scene.restart();
    });
    
    // Also restart with Enter key or Space key
    this.input.keyboard.once("keydown-ENTER", () => {
      this.scene.restart();
    });
    this.input.keyboard.once("keydown-SPACE", () => {
      this.scene.restart();
    });
  }

  // Handle window resize and other frame updates
  update() {
    // This is called every frame
    // Check for skin changes and update sprite accordingly
    if (this.player) {
      const currentSkinFrame = SkinManager.getCurrentSkinFrame();
      
      // Update sprite frame if skin changed
      if (currentSkinFrame !== this.lastSkinFrame) {
        this.player.setFrame(currentSkinFrame);
        this.lastSkinFrame = currentSkinFrame;
        
        // Update animation controller with new skin
        if (this.animationController) {
          this.animationController.updateSprite(this.player);
        }
        
        console.log(`Skin changed to frame: ${currentSkinFrame}`);
      }
    }
    
    // Update visual effects for special skins
    this.updateSkinEffects();
  }

  /**
   * Update visual effects based on current skin
   */
  updateSkinEffects() {
    const currentSkin = SkinManager.getCurrentSkin();
    if (!currentSkin?.visual) return;
    
    const visual = currentSkin.visual;
    
    // Handle glow effect
    if (visual.glowEffect && !this.glowEffect) {
      this.createGlowEffect();
    } else if (!visual.glowEffect && this.glowEffect) {
      this.removeGlowEffect();
    }
    
    // Handle special effects
    if (visual.specialEffect === 'color-shift' && this.player) {
      // Subtle color shifting effect for chameleon
      const time = this.time.now * 0.002;
      const hue = Math.sin(time) * 30; // Shift hue by ±30 degrees
      this.player.setTint(Phaser.Display.Color.HSVToRGB(hue / 360, 0.3, 1).color);
    }
  }

  /**
   * Create persistent glow effect around player
   */
  createGlowEffect() {
    if (this.glowEffect) return;
    
    const currentSkin = SkinManager.getCurrentSkin();
    const glowColor = currentSkin?.visual?.primaryColor ? 
      Phaser.Display.Color.HexStringToColor(currentSkin.visual.primaryColor).color :
      0xffffff;
    
    this.glowEffect = this.add.graphics();
    this.glowEffect.lineStyle(3, glowColor, 0.6);
    this.glowEffect.strokeCircle(0, 0, this.player.displayWidth * 0.7);
    this.glowEffect.setDepth(this.player.depth - 1);
    
    // Make glow pulse
    this.tweens.add({
      targets: this.glowEffect,
      alpha: 0.3,
      scaleX: 1.2,
      scaleY: 1.2,
      duration: 1000,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });
  }

  /**
   * Remove glow effect
   */
  removeGlowEffect() {
    if (this.glowEffect) {
      this.tweens.killTweensOf(this.glowEffect);
      this.glowEffect.destroy();
      this.glowEffect = null;
    }
  }
}

export default GameScene;