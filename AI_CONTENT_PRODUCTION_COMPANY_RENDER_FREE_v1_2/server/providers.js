// Provider adapters are deliberately explicit and fail closed until a vendor is selected.
// Add vendor SDK calls here; never mark a production job complete without validating real output files.
export async function generateScript(_brief) {
  throw new Error('LLM provider belum dikonfigurasi.');
}
export async function generateImages(_script) {
  throw new Error('Image generation provider belum dikonfigurasi.');
}
export async function generateVideo(_script, _images) {
  throw new Error('Video generation provider belum dikonfigurasi.');
}
export async function generateVoiceover(_script) {
  throw new Error('Text-to-speech provider belum dikonfigurasi.');
}
export async function renderFinalVideo(_assets) {
  throw new Error('Video renderer belum dikonfigurasi.');
}
