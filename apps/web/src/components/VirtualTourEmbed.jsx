import { useState, useCallback } from "react";
import { Play, X, Share2, House, ExternalLink, Copy, Check } from "lucide-react";

/* ─── helpers ────────────────────────────────────────────────── */

/**
 * Converts a YouTube watch URL to an embed URL.
 * Handles: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID
 */
function toYouTubeEmbed(url) {
  try {
    const u = new URL(url);
    let videoId = null;

    if (u.hostname.includes("youtu.be")) {
      videoId = u.pathname.slice(1);
    } else if (u.hostname.includes("youtube.com")) {
      if (u.pathname.startsWith("/shorts/")) {
        videoId = u.pathname.replace("/shorts/", "");
      } else {
        videoId = u.searchParams.get("v");
      }
    }

    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
    }
  } catch {
    // not a valid URL
  }
  return null;
}

/**
 * Returns the resolved embed URL and the platform type.
 */
function resolveEmbedUrl(tourUrl) {
  if (!tourUrl) return { embedUrl: null, platform: null };

  const lower = tourUrl.toLowerCase();

  // YouTube
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    const embed = toYouTubeEmbed(tourUrl);
    return { embedUrl: embed || tourUrl, platform: "youtube" };
  }

  // Matterport
  if (lower.includes("matterport.com")) {
    // Convert share URLs to embed URLs: matterport.com/show/?m=ID → my.matterport.com/show/?m=ID
    let url = tourUrl;
    if (!lower.includes("my.matterport.com") && !lower.includes("/embed")) {
      url = tourUrl.replace("matterport.com", "my.matterport.com");
      if (!url.includes("play=1")) {
        url += (url.includes("?") ? "&" : "?") + "play=1";
      }
    }
    return { embedUrl: url, platform: "matterport" };
  }

  // Generic iframe
  return { embedUrl: tourUrl, platform: "generic" };
}

/** Build sandbox / allow attributes per platform */
function iframeProps(platform) {
  const base = {
    className: "w-full h-full border-0",
    allowFullScreen: true,
    loading: "lazy",
  };

  if (platform === "matterport") {
    return {
      ...base,
      allow: "autoplay; fullscreen; xr-spatial-tracking",
      sandbox: "allow-scripts allow-same-origin allow-popups allow-forms allow-presentation",
    };
  }

  if (platform === "youtube") {
    return {
      ...base,
      allow: "autoplay; encrypted-media; picture-in-picture; fullscreen",
    };
  }

  return {
    ...base,
    allow: "autoplay; fullscreen",
    sandbox: "allow-scripts allow-same-origin allow-popups allow-forms allow-presentation",
  };
}

/* ─── sub-components ────────────────────────────────────────── */

function Placeholder({ title }) {
  return (
    <div className="w-full aspect-video rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center gap-3 text-gray-400 select-none">
      <House className="w-12 h-12 text-gray-300" />
      <p className="text-sm font-medium">Visite virtuelle à venir</p>
      {title && <p className="text-xs text-gray-400">{title}</p>}
    </div>
  );
}

function TourModal({ open, embedUrl, platform, title, tourUrl, onClose }) {
  const [copied, setCopied] = useState(false);

  const handleShare = useCallback(() => {
    navigator.clipboard.writeText(tourUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [tourUrl]);

  if (!open) return null;

  const props = iframeProps(platform);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-gray-900 rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col">
        {/* Modal header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gray-800">
          <div className="flex items-center gap-2">
            <House className="w-4 h-4 text-[#C8A96E]" />
            <span className="text-sm font-medium text-white truncate max-w-xs">
              {title || "Visite virtuelle"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-xs text-white transition-colors"
            >
              {copied ? (
                <><Check className="w-3.5 h-3.5 text-green-400" /> Copié !</>
              ) : (
                <><Share2 className="w-3.5 h-3.5" /> Partager</>
              )}
            </button>
            <a
              href={tourUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-xs text-white transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Ouvrir
            </a>
            <button
              onClick={onClose}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-gray-700 hover:bg-red-600 text-white transition-colors"
              aria-label="Fermer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Iframe */}
        <div className="aspect-video w-full">
          <iframe
            src={embedUrl}
            title={title || "Visite virtuelle"}
            {...props}
          />
        </div>
      </div>
    </div>
  );
}

/* ─── main component ────────────────────────────────────────── */

/**
 * VirtualTourEmbed
 *
 * Props:
 *   tourUrl   — Matterport, YouTube, or any iframe URL
 *   title     — Display title (optional)
 *   thumbnail — Background image URL for the launch button (optional)
 */
export default function VirtualTourEmbed({ tourUrl, title, thumbnail }) {
  const [open, setOpen] = useState(false);

  const { embedUrl, platform } = resolveEmbedUrl(tourUrl);

  if (!tourUrl || !embedUrl) {
    return <Placeholder title={title} />;
  }

  return (
    <>
      {/* Launch button / thumbnail */}
      <div
        className="relative w-full aspect-video rounded-2xl overflow-hidden cursor-pointer group"
        onClick={() => setOpen(true)}
        role="button"
        aria-label={`Lancer la visite virtuelle${title ? ` — ${title}` : ""}`}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setOpen(true); }}
      >
        {/* Background */}
        {thumbnail ? (
          <img
            src={thumbnail}
            alt={title || "Visite virtuelle"}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900" />
        )}

        {/* Dark overlay */}
        <div className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition-colors" />

        {/* Play button */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center group-hover:scale-110 transition-transform duration-200 shadow-xl">
            <Play className="w-7 h-7 text-white fill-white translate-x-0.5" />
          </div>
          <div className="text-center">
            <p className="text-white font-semibold text-sm drop-shadow">
              Lancer la visite virtuelle
            </p>
            {title && (
              <p className="text-white/70 text-xs mt-0.5">{title}</p>
            )}
          </div>
        </div>

        {/* Platform badge */}
        {platform === "matterport" && (
          <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm text-white text-xs px-2.5 py-1 rounded-full font-medium">
            Matterport 3D
          </div>
        )}
        {platform === "youtube" && (
          <div className="absolute top-3 right-3 bg-red-600/90 backdrop-blur-sm text-white text-xs px-2.5 py-1 rounded-full font-medium">
            YouTube
          </div>
        )}
      </div>

      <TourModal
        open={open}
        embedUrl={embedUrl}
        platform={platform}
        title={title}
        tourUrl={tourUrl}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
