export async function enterExamFullscreen() {
  if (document.fullscreenElement || !document.documentElement?.requestFullscreen) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // Browser permissions can deny fullscreen; the exam remains usable normally.
    }
  }
}
