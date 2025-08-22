// Utility functions for localStorage
class StorageUtil {
    static getHighScore() {
        const score = localStorage.getItem('tapDodgeHighScore');
        return score ? parseInt(score, 10) : 0;
    }
    
    static setHighScore(score) {
        localStorage.setItem('tapDodgeHighScore', score.toString());
    }
    
    static getUnlockedSkins() {
        const skins = localStorage.getItem('tapDodgeUnlockedSkins');
        return skins ? JSON.parse(skins) : ['circle']; // circle is default unlocked
    }
    
    static setUnlockedSkins(skins) {
        localStorage.setItem('tapDodgeUnlockedSkins', JSON.stringify(skins));
    }
}

export default StorageUtil;