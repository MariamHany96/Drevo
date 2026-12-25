export function isVideoMediaSource(src?: string | null): boolean {
  if (!src) return false;
  const s = src.trim().toLowerCase();
  return (
    s.startsWith('data:video/') ||
    /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/.test(s) ||
    s.includes('youtube.com/') ||
    s.includes('youtu.be/')
  );
}
