/**
 * AnimationController - Manages character animations and visual effects
 * 
 * Handles idle animations, movement transitions, special effects,
 * and synchronization with game events
 */
class AnimationController {
    constructor(scene, sprite) {
        this.scene = scene;
        this.sprite = sprite;
        this.currentAnimation = null;
        this.animationQueue = [];
        this.isPlaying = false;
        this.effects = [];
        
        // Animation configuration
        this.config = {
            idle: {
                enabled: true,
                duration: 2000,
                scaleAmount: 0.05,
                floatAmount: 5
            },
            movement: {
                enabled: true,
                duration: 200,
                scaleAmount: 0.2,
                rotationAmount: 0.1
            },
            impact: {
                enabled: true,
                duration: 150,
                scaleAmount: 0.3,
                flashColor: 0xffff00,
                flashAlpha: 0.5
            },
            unlock: {
                enabled: true,
                duration: 1000,
                scaleAmount: 0.5,
                rotationAmount: Math.PI * 2,
                glowColor: 0x00ff00,
                particleCount: 20
            }
        };
        
        // Initialize animations
        this.initializeAnimations();
    }

    /**
     * Initialize animation system
     */
    initializeAnimations() {
        if (!this.sprite) {
            console.warn('AnimationController: No sprite provided');
            return;
        }
        
        // Store original properties
        this.originalScale = this.sprite.scaleX || 1;
        this.originalRotation = this.sprite.rotation || 0;
        this.originalX = this.sprite.x;
        this.originalY = this.sprite.y;
        
        // Start idle animation by default
        this.playIdle();
    }

    /**
     * Play idle animation (subtle breathing/floating effect)
     * @param {Object} skinConfig - Optional skin-specific configuration
     */
    playIdle(skinConfig = null) {
        if (!this.config.idle.enabled || !this.sprite) return;
        
        this.stopCurrentAnimation();
        this.currentAnimation = 'idle';
        
        // Apply skin-specific idle behavior
        const idleConfig = this.mergeConfig(this.config.idle, skinConfig?.idle || {});
        
        // Breathing effect (scale pulsing)
        this.scene.tweens.add({
            targets: this.sprite,
            scaleX: this.originalScale + idleConfig.scaleAmount,
            scaleY: this.originalScale + idleConfig.scaleAmount,
            duration: idleConfig.duration / 2,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1,
            onStart: () => {
                this.isPlaying = true;
            }
        });
        
        // Floating effect (subtle vertical movement)
        this.scene.tweens.add({
            targets: this.sprite,
            y: this.originalY - idleConfig.floatAmount,
            duration: idleConfig.duration,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });
    }

    /**
     * Play movement animation when player moves
     * @param {string} direction - 'left' or 'right'
     * @param {Object} skinConfig - Optional skin-specific configuration
     */
    playMovement(direction, skinConfig = null) {
        if (!this.config.movement.enabled || !this.sprite) return;
        
        const movementConfig = this.mergeConfig(this.config.movement, skinConfig?.movement || {});
        
        // Quick scale pulse
        this.scene.tweens.add({
            targets: this.sprite,
            scaleX: this.originalScale + movementConfig.scaleAmount,
            scaleY: this.originalScale + movementConfig.scaleAmount,
            duration: movementConfig.duration / 2,
            ease: 'Back.easeOut',
            yoyo: true,
            onComplete: () => {
                // Return to idle after movement
                this.playIdle(skinConfig);
            }
        });
        
        // Slight rotation based on direction
        const rotationDirection = direction === 'left' ? -1 : 1;
        this.scene.tweens.add({
            targets: this.sprite,
            rotation: this.originalRotation + (movementConfig.rotationAmount * rotationDirection),
            duration: movementConfig.duration,
            ease: 'Quad.easeOut',
            yoyo: true
        });
    }

    /**
     * Play impact animation when narrowly avoiding obstacles
     * @param {Object} skinConfig - Optional skin-specific configuration
     */
    playImpact(skinConfig = null) {
        if (!this.config.impact.enabled || !this.sprite) return;
        
        const impactConfig = this.mergeConfig(this.config.impact, skinConfig?.impact || {});
        
        // Quick shake effect
        this.scene.tweens.add({
            targets: this.sprite,
            x: this.sprite.x + 5,
            duration: impactConfig.duration / 4,
            ease: 'Power2',
            yoyo: true,
            repeat: 3
        });
        
        // Flash effect
        this.createFlashEffect(impactConfig.flashColor, impactConfig.flashAlpha, impactConfig.duration);
        
        // Scale pulse
        this.scene.tweens.add({
            targets: this.sprite,
            scaleX: this.originalScale + impactConfig.scaleAmount,
            scaleY: this.originalScale + impactConfig.scaleAmount,
            duration: impactConfig.duration,
            ease: 'Elastic.easeOut',
            yoyo: true
        });
    }

    /**
     * Play unlock celebration animation
     * @param {Object} skinConfig - Optional skin-specific configuration
     */
    playUnlock(skinConfig = null) {
        if (!this.config.unlock.enabled || !this.sprite) return;
        
        const unlockConfig = this.mergeConfig(this.config.unlock, skinConfig?.unlock || {});
        
        // Scale up with bounce
        this.scene.tweens.add({
            targets: this.sprite,
            scaleX: this.originalScale + unlockConfig.scaleAmount,
            scaleY: this.originalScale + unlockConfig.scaleAmount,
            duration: unlockConfig.duration / 2,
            ease: 'Elastic.easeOut',
            yoyo: true
        });
        
        // Rotation
        this.scene.tweens.add({
            targets: this.sprite,
            rotation: this.originalRotation + unlockConfig.rotationAmount,
            duration: unlockConfig.duration,
            ease: 'Quad.easeInOut'
        });
        
        // Glow effect
        this.createGlowEffect(unlockConfig.glowColor, unlockConfig.duration);
        
        // Particle burst
        this.createParticleEffect(unlockConfig.particleCount, unlockConfig.duration);
        
        // Return to idle after celebration
        this.scene.time.delayedCall(unlockConfig.duration, () => {
            this.playIdle(skinConfig);
        });
    }

    /**
     * Create flash effect around the sprite
     * @param {number} color - Flash color
     * @param {number} alpha - Flash alpha
     * @param {number} duration - Flash duration
     */
    createFlashEffect(color, alpha, duration) {
        const flash = this.scene.add.graphics();
        flash.fillStyle(color, alpha);
        flash.fillCircle(this.sprite.x, this.sprite.y, this.sprite.displayWidth);
        flash.setDepth(this.sprite.depth - 1);
        
        this.effects.push(flash);
        
        this.scene.tweens.add({
            targets: flash,
            alpha: 0,
            scaleX: 2,
            scaleY: 2,
            duration: duration,
            onComplete: () => {
                flash.destroy();
                this.effects = this.effects.filter(effect => effect !== flash);
            }
        });
    }

    /**
     * Create glow effect around the sprite
     * @param {number} color - Glow color
     * @param {number} duration - Glow duration
     */
    createGlowEffect(color, duration) {
        const glow = this.scene.add.graphics();
        glow.lineStyle(4, color, 0.8);
        glow.strokeCircle(this.sprite.x, this.sprite.y, this.sprite.displayWidth * 0.8);
        glow.setDepth(this.sprite.depth - 1);
        
        this.effects.push(glow);
        
        this.scene.tweens.add({
            targets: glow,
            alpha: 0,
            scaleX: 3,
            scaleY: 3,
            duration: duration,
            ease: 'Quad.easeOut',
            onComplete: () => {
                glow.destroy();
                this.effects = this.effects.filter(effect => effect !== glow);
            }
        });
    }

    /**
     * Create particle burst effect
     * @param {number} count - Number of particles
     * @param {number} duration - Animation duration
     */
    createParticleEffect(count, duration) {
        const particles = [];
        
        for (let i = 0; i < count; i++) {
            const particle = this.scene.add.graphics();
            particle.fillStyle(Phaser.Display.Color.RandomRGB().color, 1);
            particle.fillCircle(0, 0, Phaser.Math.Between(2, 6));
            particle.x = this.sprite.x + Phaser.Math.Between(-10, 10);
            particle.y = this.sprite.y + Phaser.Math.Between(-10, 10);
            particle.setDepth(this.sprite.depth + 1);
            
            particles.push(particle);
            this.effects.push(particle);
            
            // Animate particle
            const angle = Phaser.Math.Between(0, 360) * Math.PI / 180;
            const distance = Phaser.Math.Between(50, 100);
            const targetX = particle.x + Math.cos(angle) * distance;
            const targetY = particle.y + Math.sin(angle) * distance;
            
            this.scene.tweens.add({
                targets: particle,
                x: targetX,
                y: targetY,
                alpha: 0,
                scaleX: 0,
                scaleY: 0,
                duration: duration * 0.8,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    particle.destroy();
                    this.effects = this.effects.filter(effect => effect !== particle);
                }
            });
        }
    }

    /**
     * Stop current animation
     */
    stopCurrentAnimation() {
        if (this.sprite) {
            this.scene.tweens.killTweensOf(this.sprite);
        }
        this.currentAnimation = null;
        this.isPlaying = false;
    }

    /**
     * Clear all effects
     */
    clearEffects() {
        this.effects.forEach(effect => {
            if (effect && effect.destroy) {
                effect.destroy();
            }
        });
        this.effects = [];
    }

    /**
     * Update sprite reference (useful when skin changes)
     * @param {Phaser.GameObjects.Sprite} newSprite - New sprite reference
     */
    updateSprite(newSprite) {
        if (this.sprite) {
            this.stopCurrentAnimation();
        }
        
        this.sprite = newSprite;
        this.originalX = newSprite.x;
        this.originalY = newSprite.y;
        this.originalScale = newSprite.scaleX || 1;
        this.originalRotation = newSprite.rotation || 0;
        
        // Resume idle animation
        this.playIdle();
    }

    /**
     * Set animation configuration
     * @param {string} animationType - Type of animation (idle, movement, impact, unlock)
     * @param {Object} config - Configuration object
     */
    setAnimationConfig(animationType, config) {
        if (this.config[animationType]) {
            this.config[animationType] = { ...this.config[animationType], ...config };
        }
    }

    /**
     * Enable/disable specific animation type
     * @param {string} animationType - Type of animation
     * @param {boolean} enabled - Whether to enable the animation
     */
    setAnimationEnabled(animationType, enabled) {
        if (this.config[animationType]) {
            this.config[animationType].enabled = enabled;
        }
    }

    /**
     * Get current animation status
     * @returns {Object} Current animation info
     */
    getAnimationStatus() {
        return {
            current: this.currentAnimation,
            isPlaying: this.isPlaying,
            effectsCount: this.effects.length
        };
    }

    /**
     * Merge configuration objects
     * @param {Object} base - Base configuration
     * @param {Object} override - Override configuration
     * @returns {Object} Merged configuration
     */
    mergeConfig(base, override) {
        return { ...base, ...override };
    }

    /**
     * Destroy the animation controller and clean up
     */
    destroy() {
        this.stopCurrentAnimation();
        this.clearEffects();
        this.sprite = null;
        this.scene = null;
    }
}

export default AnimationController;