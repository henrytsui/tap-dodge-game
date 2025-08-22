// Test the GameScene.js file for syntax errors
const fs = require('fs');

try {
  // Read the file
  const code = fs.readFileSync('/home/seerdev/ht/projects/tap-dodge-game/src/scenes/GameScene.js', 'utf8');
  
  // Try to parse it as a module
  new Function('import', code);
  console.log('No syntax errors found');
} catch (error) {
  console.log('Syntax error found:', error.message);
  console.log('At line:', error.lineNumber);
}