// Sound effects using Web Audio API
class SoundManager {
    constructor() {
        this.audioContext = null;
        this.initAudioContext();
    }
    
    initAudioContext() {
        try {
            // Create audio context
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API is not supported in this browser');
        }
    }
    
    playSound(frequency, duration, type = 'sine') {
        if (!this.audioContext) return;
        
        // Create oscillator and gain node
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        // Connect nodes
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        // Set oscillator type and frequency
        oscillator.type = type;
        oscillator.frequency.value = frequency;
        
        // Set volume envelope
        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration / 1000);
        
        // Start and stop oscillator
        oscillator.start();
        oscillator.stop(this.audioContext.currentTime + duration / 1000);
    }
    
    playTapSound() {
        this.playSound(440, 100, 'sine'); // A4 note for 100ms
    }
    
    playScoreSound() {
        this.playSound(523.25, 150, 'sine'); // C5 note for 150ms
    }
    
    playGameOverSound() {
        this.playSound(220, 300, 'square'); // A3 note for 300ms with square wave
    }
}

// Create a singleton instance
const soundManager = new SoundManager();
export default soundManager;