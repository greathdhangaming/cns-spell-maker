export const theme = {
  bg: '#000000',
  surface: '#111111',
  card: '#1a1a1a',
  magenta: '#ff80cc',   // primary — headings, main CTAs, spell names
  cyan: '#80f0ff',      // secondary — effects, costs, metadata
  yellow: '#ffe980',    // tertiary — limitations, savings
  text: '#f0f0f0',
  textDim: '#666666',
  border: '#2a2a2a',
  danger: '#ff80cc',    // reuse magenta for removes/errors

  // aliases so existing code keeps working
  get accent() { return this.magenta; },
  get accentDim() { return '#99607f'; },
  get success() { return this.yellow; },
};
