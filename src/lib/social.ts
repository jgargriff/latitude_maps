// Understands links to YouTube, TikTok and Instagram posts: which platform,
// the post's ID, the address of the embedded player, and a thumbnail when the
// platform offers one without logging in (YouTube only).

export type Platform = 'youtube' | 'tiktok' | 'instagram';

export const PLATFORMS: { value: Platform; title: string }[] = [
  { value: 'youtube', title: 'YouTube' },
  { value: 'tiktok', title: 'TikTok' },
  { value: 'instagram', title: 'Instagram' },
];

export const platformName = (p: Platform) => PLATFORMS.find((x) => x.value === p)?.title ?? p;

export interface ParsedSocial {
  platform: Platform;
  id: string;
  /** Player address, set to start playing (used after someone taps play). */
  embedUrl: string;
  /** Free thumbnail, if the platform provides one. */
  thumbnail?: string;
  /** Tall (phone-shaped) or wide video. */
  orientation: 'vertical' | 'horizontal';
}

function toUrl(input: string): URL | null {
  try {
    return new URL(input.trim());
  } catch {
    return null;
  }
}

/** Which platform a link belongs to, or null. */
export function detectPlatform(input: string): Platform | null {
  const host = toUrl(input)?.hostname.replace(/^(www|m|vm|vt)\./, '');
  if (!host) return null;
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') return 'youtube';
  if (host === 'tiktok.com') return 'tiktok';
  if (host === 'instagram.com' || host === 'instagr.am') return 'instagram';
  return null;
}

export function parseSocialUrl(input: string): ParsedSocial | null {
  const u = toUrl(input);
  if (!u) return null;
  const host = u.hostname.replace(/^(www|m)\./, '');
  const platform = detectPlatform(input);

  if (platform === 'youtube') {
    const isShort = u.pathname.startsWith('/shorts/');
    const id =
      host === 'youtu.be'
        ? u.pathname.slice(1).split('/')[0]
        : (u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]);
    if (!id || !/^[\w-]{6,20}$/.test(id)) return null;
    return {
      platform,
      id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      orientation: isShort ? 'vertical' : 'horizontal',
    };
  }

  if (platform === 'tiktok') {
    // Full links only: tiktok.com/@name/video/1234567890123456789
    // (Short vm.tiktok.com links hide the video number.)
    const id = u.pathname.match(/\/video\/(\d{8,25})/)?.[1];
    if (!id) return null;
    return {
      platform,
      id,
      embedUrl: `https://www.tiktok.com/player/v1/${id}?autoplay=1&rel=0&description=1&music_info=1`,
      orientation: 'vertical',
    };
  }

  if (platform === 'instagram') {
    const match = u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]{5,40})/);
    if (!match) return null;
    const kind = match[1] === 'p' ? 'p' : 'reel';
    return {
      platform,
      id: match[2],
      embedUrl: `https://www.instagram.com/${kind}/${match[2]}/embed/`,
      orientation: kind === 'reel' ? 'vertical' : 'horizontal',
    };
  }

  return null;
}

/** Message for the Studio when a link can't be used. */
export function socialUrlProblem(platform: Platform | undefined, input: string | undefined): string | true {
  if (!input) return true;
  const detected = detectPlatform(input);
  if (!detected) return 'Use a link to a YouTube, TikTok or Instagram post.';
  if (platform && detected !== platform) return `This looks like a ${platformName(detected)} link, but the platform is set to ${platformName(platform)}.`;
  if (!parseSocialUrl(input)) {
    if (detected === 'tiktok') {
      return 'Use the full TikTok link (it contains /video/ and a long number). Open the short link in a browser and copy the address it opens.';
    }
    if (detected === 'instagram') return 'Use a link to a single Instagram post or reel (it contains /p/ or /reel/).';
    return 'Use a link to a single YouTube video.';
  }
  return true;
}
