/**
 * Babel Configuration
 * 
 * Enables React Compiler and other transforms
 */

module.exports = {
  presets: [],
  plugins: [
    [
      'babel-plugin-react-compiler',
      {
        target: '19',                    // React 19.2
        panicThreshold: 'none',          // Skip problematic components, don't fail build
        compilationMode: 'all',          // Compile all eligible functions
      },
    ],
  ],
}
