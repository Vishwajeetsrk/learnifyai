export type CourseEntitlementInput = {
  isAdmin?: boolean;
  isEnrolled?: boolean;
  enrollmentStatus?: string | null;
  progressPct?: number | null;
  hasSavedProgress?: boolean;
  hasCertificate?: boolean;
};

export function hasCourseToolAccess(input: CourseEntitlementInput) {
  return Boolean(
    input.isAdmin ||
    input.isEnrolled ||
    input.enrollmentStatus === "completed" ||
    (input.progressPct ?? 0) > 0 ||
    input.hasSavedProgress ||
    input.hasCertificate,
  );
}

export function getCourseActionLabel(progressPct?: number | null, status?: string | null) {
  if (status === "completed") return "Review";
  return (progressPct ?? 0) > 0 ? "Resume" : "Start";
}

export type LessonResumeCandidate = { id: string };
export type LessonProgressCandidate = {
  lesson_id: string;
  completed?: boolean | null;
  updated_at?: string | null;
};

export function chooseResumeLessonId(
  lessons: LessonResumeCandidate[],
  progressRows: LessonProgressCandidate[],
  unlockedLessonIds: Set<string>,
) {
  const latest = [...progressRows]
    .filter((p) => unlockedLessonIds.has(p.lesson_id))
    .sort(
      (a, b) => new Date(b.updated_at ?? 0).getTime() - new Date(a.updated_at ?? 0).getTime(),
    )[0];
  return (
    lessons.find((lesson) => lesson.id === latest?.lesson_id)?.id ??
    lessons.find(
      (lesson) =>
        unlockedLessonIds.has(lesson.id) &&
        !progressRows.some((p) => p.lesson_id === lesson.id && p.completed),
    )?.id ??
    lessons[0]?.id ??
    null
  );
}

export type PlayableLessonCandidate = LessonResumeCandidate & { video_url?: string | null };

export function isPlayableLessonVideo(videoUrl: string | null | undefined) {
  return buildCourseVideoEmbedUrl(videoUrl).ok;
}

export function choosePlayableResumeLessonId(
  lessons: PlayableLessonCandidate[],
  progressRows: LessonProgressCandidate[],
  unlockedLessonIds: Set<string>,
) {
  const playable = lessons.filter(
    (lesson) => unlockedLessonIds.has(lesson.id) && isPlayableLessonVideo(lesson.video_url),
  );
  if (!playable.length) return null;
  const playableIds = new Set(playable.map((lesson) => lesson.id));
  return chooseResumeLessonId(playable, progressRows, playableIds) ?? playable[0]?.id ?? null;
}

export function extractYouTubeVideoId(input: string): string | null {
  const value = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(value)) return value;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = url.pathname.slice(1).slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.endsWith("youtube.com")) {
      const watchId = url.searchParams.get("v");
      if (watchId) {
        const id = watchId.slice(0, 11);
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      const match = url.pathname.match(/\/(embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[2];
    }
  } catch {
    return null;
  }
  return null;
}

export function extractGoogleDriveFileId(input: string): string | null {
  const value = (input || "").trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "drive.google.com" && host !== "docs.google.com") return null;

    // /file/d/<ID>/view or /file/d/<ID>/preview
    const pathMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
    if (pathMatch) return pathMatch[1];

    // /open?id=<ID> or /uc?id=<ID>
    const queryId = url.searchParams.get("id");
    if (queryId && /^[a-zA-Z0-9_-]{10,}$/.test(queryId)) return queryId;
  } catch {
    return null;
  }
  return null;
}

export type CourseVideoEmbed =
  | { ok: true; src: string; isYoutube: boolean; isGoogleDrive?: boolean }
  | { ok: false; message: string; reason: "missing-url" | "invalid-url" };

export function buildCourseVideoEmbedUrl(
  input: string | null | undefined,
  startSeconds = 0,
  origin?: string,
): CourseVideoEmbed {
  const raw = input?.trim();
  if (!raw) {
    return {
      ok: false,
      reason: "missing-url",
      message: "This lesson does not have a video attached yet.",
    };
  }

  const driveId = extractGoogleDriveFileId(raw);
  if (driveId) {
    return {
      ok: true,
      src: `https://drive.google.com/file/d/${driveId}/preview`,
      isYoutube: false,
      isGoogleDrive: true,
    };
  }

  const videoId = extractYouTubeVideoId(raw);
  if (videoId) {
    const url = new URL(`https://www.youtube.com/embed/${videoId}`);
    url.searchParams.set("autoplay", "1");
    url.searchParams.set("rel", "0");
    url.searchParams.set("modestbranding", "1");
    url.searchParams.set("enablejsapi", "1");
    if (startSeconds > 0) url.searchParams.set("start", Math.floor(startSeconds).toString());
    if (origin) url.searchParams.set("origin", origin);
    return { ok: true, src: url.toString(), isYoutube: true };
  }

  // Support local / relative video URLs (e.g. /videos/courses/ui-ux/...)
  if (raw.startsWith("/") || raw.startsWith("./")) {
    return { ok: true, src: raw, isYoutube: false };
  }

  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "");
    if (host.includes("youtube") || host === "youtu.be") {
      return {
        ok: false,
        reason: "invalid-url",
        message: "This YouTube URL is invalid or missing a video ID.",
      };
    }
    return { ok: true, src: url.toString(), isYoutube: false };
  } catch {
    return {
      ok: false,
      reason: "invalid-url",
      message:
        "This lesson video URL is invalid. Ask an admin or creator to replace it with a valid YouTube link.",
    };
  }
}
