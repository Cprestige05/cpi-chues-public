
/**
 * Validates if a given URL is a valid YouTube or Vimeo link.
 * @param {string} url - The URL to validate
 * @returns {boolean} - True if valid or empty, false otherwise
 */
export const isValidVideoUrl = (url) => {
  if (!url || url.trim() === '') return true; // Optional field
  
  const ytRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.?be)\/.+$/;
  const vimeoRegex = /^(https?:\/\/)?(www\.)?(vimeo\.com)\/.+$/;
  
  return ytRegex.test(url) || vimeoRegex.test(url);
};

/**
 * Converts a YouTube or Vimeo URL to its embeddable iframe URL.
 * @param {string} url - The original video URL
 * @returns {string|null} - The embed URL or null if invalid
 */
export const getVideoEmbedUrl = (url) => {
  if (!url || url.trim() === '') return null;
  
  // YouTube
  const ytMatch = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }
  
  // Vimeo
  const vimeoMatch = url.match(/(?:vimeo\.com\/)(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]+\/)?videos\/|album\/(?:\d+\/)?video\/|)(\d+)(?:$|\/|\?)/i);
  if (vimeoMatch && vimeoMatch[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }
  
  return null;
};
