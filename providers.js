// Adapter provider AI: implementasikan sesuai vendor yang dipilih.
// Jangan menganggap job selesai sebelum API benar-benar mengembalikan aset valid.
export async function generateScript(brief){ throw new Error('LLM provider belum dikonfigurasi'); }
export async function generateVisuals(script){ throw new Error('Image/video provider belum dikonfigurasi'); }
export async function generateVoiceover(script){ throw new Error('TTS provider belum dikonfigurasi'); }
export async function renderVideo(assets){ throw new Error('Rendering pipeline belum dikonfigurasi'); }
