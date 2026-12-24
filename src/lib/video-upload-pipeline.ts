/**
 * Learnify AI — High-Speed Video Compression + Resumable Chunked (TUS) Upload Pipeline
 *
 * Designed for Creator Studio uploads up to 2 GB (e.g. 1.45 GB screen recordings / 4K video):
 * 1. Inspects video dimensions, duration, and size.
 * 2. Optional/Automatic client-side perceptual HD compression (caps to 1080p/720p crisp bitrate)
 *    with real-time progress and automatic fallback if original is already optimal.
 * 3. Uploads via Supabase Storage TUS Resumable Upload protocol (6 MB chunks, automatic retries,
 *    real-time throughput speed in MB/s, ETA, and clean abort support).
 */

import { supabase } from "@/integrations/supabase/client";

export const MAX_CREATOR_VIDEO_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB
export const FREE_TIER_SAFE_BYTES = 44 * 1024 * 1024; // 44 MB (safely below Supabase Free 50 MB hard cap)
export const FREE_TIER_TARGET_BYTES = 41 * 1024 * 1024; // 41 MB encode budget leaving container headroom

export class StorageBucketLimitError extends Error {
  readonly fileSize: number;
  readonly bucket: string;
  constructor(bucket: string, fileSize: number) {
    super(
      `File (${formatBytesCompact(fileSize)}) exceeds the '${bucket}' bucket size limit.`,
    );
    this.name = "StorageBucketLimitError";
    this.bucket = bucket;
    this.fileSize = fileSize;
  }
}

export type CompressionPreset = "smart_hd" | "compact_720p" | "original";

export interface VideoMetadataInfo {
  width: number;
  height: number;
  durationSec: number;
  sizeBytes: number;
}

export interface UploadProgressSnapshot {
  stage: "inspecting" | "compressing" | "uploading" | "finalizing";
  percent: number;
  detail: string;
  originalBytes: number;
  currentBytes: number;
  speedBytesPerSec?: number;
  etaSeconds?: number;
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let val = bytes;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) {
    val /= 1024;
    u++;
  }
  return `${val >= 100 || u === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[u]}`;
}

export async function inspectVideoMetadata(file: File): Promise<VideoMetadataInfo> {
  if (typeof document === "undefined") {
    return { width: 1920, height: 1080, durationSec: 0, sizeBytes: file.size };
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    let settled = false;

    const finish = (info: VideoMetadataInfo) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(url);
      resolve(info);
    };

    const timeout = window.setTimeout(() => {
      finish({ width: 1920, height: 1080, durationSec: 0, sizeBytes: file.size });
    }, 4000);

    video.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      finish({
        width: video.videoWidth || 1920,
        height: video.videoHeight || 1080,
        durationSec: Number.isFinite(video.duration) ? video.duration : 0,
        sizeBytes: file.size,
      });
    };

    video.onerror = () => {
      window.clearTimeout(timeout);
      finish({ width: 1920, height: 1080, durationSec: 0, sizeBytes: file.size });
    };

    video.src = url;
  });
}

function selectSupportedMimeType(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  const candidates = [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // skip
    }
  }
  return null;
}

/**
 * Compresses video cleanly in-browser preserving sharp readability and audio sync.
 * Dynamically adapts bitrate & resolution when a `targetMaxBytes` budget (e.g. 41 MB Free Tier limit)
 * is needed, while skipping unnecessary re-encodes for files already under `FREE_TIER_SAFE_BYTES`.
 */
export async function compressVideoSmart(
  file: File,
  preset: CompressionPreset,
  meta: VideoMetadataInfo,
  onProgress: (snap: UploadProgressSnapshot) => void,
  signal?: AbortSignal,
  options?: { targetMaxBytes?: number; forceCompress?: boolean },
): Promise<{ file: File; compressed: boolean; reason?: string }> {
  const targetMaxBytes = options?.targetMaxBytes;
  const forceCompress = Boolean(options?.forceCompress);

  if (preset === "original" && !forceCompress) {
    return { file, compressed: false, reason: "Original quality selected" };
  }

  // Fast path: files already under 44 MB don't need slow re-encoding unless user explicitly picks Compact 720p
  if (
    !forceCompress &&
    !targetMaxBytes &&
    preset === "smart_hd" &&
    file.size <= FREE_TIER_SAFE_BYTES
  ) {
    return {
      file,
      compressed: false,
      reason: `Already compact (${formatBytesCompact(file.size)}) — uploading directly at full quality`,
    };
  }

  const mimeType = selectSupportedMimeType();
  if (!mimeType || typeof document === "undefined") {
    return { file, compressed: false, reason: "Browser encoder unavailable — uploading chunked directly" };
  }

  // Without a size target, skip real-time browser transcode on very long recordings (> 12 min)
  if (preset === "smart_hd" && !targetMaxBytes && !forceCompress && meta.durationSec > 720) {
    return {
      file,
      compressed: false,
      reason: "Long recording (>12 min) — using fast resumable chunk upload directly",
    };
  }

  const effectiveDurationSec = meta.durationSec > 0 ? meta.durationSec : 180;
  const defaultVideoBps = preset === "compact_720p" ? 1_200_000 : 2_200_000;
  let targetAudioBps = 96_000;
  let targetVideoBps = defaultVideoBps;

  if (targetMaxBytes && targetMaxBytes > 0) {
    const budgetBits = targetMaxBytes * 8 * 0.88; // 12% margin for VBR spikes + MP4/WebM headers
    const totalBps = Math.floor(budgetBits / effectiveDurationSec);
    targetAudioBps = effectiveDurationSec > 600 ? 64_000 : 96_000;
    targetVideoBps = Math.max(280_000, Math.min(2_600_000, totalBps - targetAudioBps));
  }

  // Resolution + FPS matched to bitrate for razor-sharp text legibility
  const maxWidth =
    targetVideoBps < 550_000
      ? 854
      : targetVideoBps < 1_500_000 || preset === "compact_720p"
        ? 1280
        : 1920;
  const targetFps = effectiveDurationSec > 600 || targetVideoBps < 800_000 ? 24 : 30;

  // Compute scaled output dimensions maintaining aspect ratio (even numbers for codecs)
  const scale = meta.width > maxWidth ? maxWidth / meta.width : 1;
  const targetWidth = Math.max(2, Math.floor((meta.width * scale) / 2) * 2);
  const targetHeight = Math.max(2, Math.floor((meta.height * scale) / 2) * 2);

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.src = objectUrl;
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    // Keep element muted on speakers while routing audio into AudioContext
    video.muted = false;
    video.volume = 1;

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");

    let audioCtx: AudioContext | null = null;
    let recorder: MediaRecorder | null = null;
    let rafId = 0;
    let cleanedUp = false;

    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      cancelAnimationFrame(rafId);
      try {
        video.pause();
        video.removeAttribute("src");
        video.load();
      } catch {
        // ignore
      }
      if (audioCtx && audioCtx.state !== "closed") {
        audioCtx.close().catch(() => {});
      }
      URL.revokeObjectURL(objectUrl);
    };

    const failSafeReturnOriginal = (reason: string) => {
      cleanup();
      resolve({ file, compressed: false, reason });
    };

    if (!ctx) {
      failSafeReturnOriginal("2D canvas unavailable");
      return;
    }

    if (signal?.aborted) {
      failSafeReturnOriginal("Aborted");
      return;
    }

    const onAbort = () => {
      try {
        if (recorder && recorder.state !== "inactive") recorder.stop();
      } catch {
        // ignore
      }
      failSafeReturnOriginal("Compression cancelled");
    };
    signal?.addEventListener("abort", onAbort, { once: true });

    video.onloadedmetadata = async () => {
      try {
        const canvasStream = canvas.captureStream(targetFps);
        const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioCtx) {
            audioCtx = new AudioCtx();
            const source = audioCtx.createMediaElementSource(video);
            const dest = audioCtx.createMediaStreamDestination();
            source.connect(dest);
            dest.stream.getAudioTracks().forEach((t) => tracks.push(t));
          }
        } catch {
          // Video may have no audio track; continue with video stream cleanly
        }

        const combinedStream = new MediaStream(tracks);
        recorder = new MediaRecorder(combinedStream, {
          mimeType,
          videoBitsPerSecond: targetVideoBps,
          audioBitsPerSecond: targetAudioBps,
        });

        const chunks: BlobPart[] = [];
        let compressedBytesSoFar = 0;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunks.push(ev.data);
            compressedBytesSoFar += ev.data.size;
          }
        };

        recorder.onstop = () => {
          signal?.removeEventListener("abort", onAbort);
          const outExt = mimeType.includes("mp4") ? "mp4" : "webm";
          const outMime = mimeType.split(";")[0] || "video/webm";
          const blob = new Blob(chunks, { type: outMime });
          cleanup();

          if (signal?.aborted || blob.size === 0 || (!forceCompress && blob.size >= file.size * 0.94)) {
            resolve({
              file,
              compressed: false,
              reason: "Source video is already well-compressed — uploading original directly",
            });
            return;
          }

          const baseName = file.name.replace(/\.[^/.]+$/, "");
          const optimizedFile = new File([blob], `${baseName}_hd.${outExt}`, {
            type: outMime,
            lastModified: Date.now(),
          });
          resolve({ file: optimizedFile, compressed: true });
        };

        const drawFrame = () => {
          if (video.paused || video.ended || cleanedUp) return;
          ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
          const pct =
            video.duration > 0
              ? Math.min(99, Math.round((video.currentTime / video.duration) * 100))
              : 0;
          onProgress({
            stage: "compressing",
            percent: pct,
            detail: `Optimizing ${targetWidth}x${targetHeight} · ${formatBytesCompact(compressedBytesSoFar)} encoded`,
            originalBytes: file.size,
            currentBytes: compressedBytesSoFar || file.size,
          });
          rafId = requestAnimationFrame(drawFrame);
        };

        video.onended = () => {
          if (recorder && recorder.state !== "inactive") {
            recorder.stop();
          }
        };

        recorder.start(500);
        await video.play();
        drawFrame();
      } catch (err: any) {
        failSafeReturnOriginal(err?.message || "Compression skipped");
      }
    };

    video.onerror = () => {
      failSafeReturnOriginal("Codec could not be re-encoded in browser — uploading original");
    };
  });
}

function toBase64Utf8(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Resumable 6 MB chunk uploader using Supabase Storage's native TUS endpoint.
 * Handles multi-GB files reliably without request timeouts.
 */
export async function uploadVideoResumable(params: {
  bucket: string;
  objectPath: string;
  file: File;
  onProgress: (snap: UploadProgressSnapshot) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const { bucket, objectPath, file, onProgress, signal } = params;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Please sign in to upload course videos.");
  }

  const supabaseUrl =
    import.meta.env.VITE_SUPABASE_URL ??
    import.meta.env.NEXT_PUBLIC_SUPABASE_URL ??
    "";
  const supabaseAnonKey =
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    import.meta.env.VITE_SUPABASE_ANON_KEY ??
    import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    "";

  if (!supabaseUrl) {
    throw new Error("Supabase URL is not configured.");
  }

  const tusEndpoint = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/upload/resumable`;
  const metadata = [
    `bucketName ${toBase64Utf8(bucket)}`,
    `objectName ${toBase64Utf8(objectPath)}`,
    `contentType ${toBase64Utf8(file.type || "video/mp4")}`,
    `cacheControl ${toBase64Utf8("3600")}`,
  ].join(",");

  // 1. Initialize TUS Upload Session
  const createRes = await fetch(tusEndpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      ...(supabaseAnonKey ? { apikey: supabaseAnonKey } : {}),
      "x-upsert": "true",
      "Tus-Resumable": "1.0.0",
      "Upload-Length": String(file.size),
      "Upload-Metadata": metadata,
    },
    signal,
  });

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => "");
    // Fallback cleanly for smaller files if TUS isn't enabled on a custom endpoint
    if (file.size <= 45 * 1024 * 1024) {
      const { error: stdErr } = await supabase.storage.from(bucket).upload(objectPath, file, {
        upsert: true,
        contentType: file.type || "video/mp4",
      });
      if (stdErr) {
        if (stdErr.message?.toLowerCase().includes("maximum allowed size") || (stdErr as any).statusCode === "413") {
          throw new StorageBucketLimitError(bucket, file.size);
        }
        throw new Error(stdErr.message);
      }
      const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
      return data.publicUrl;
    }
    if (errText?.toLowerCase().includes("maximum allowed size") || createRes.status === 413) {
      throw new StorageBucketLimitError(bucket, file.size);
    }
    throw new Error(
      `Resumable upload initialization failed (${createRes.status}): ${errText || createRes.statusText}`,
    );
  }

  const locationHeader = createRes.headers.get("Location") || createRes.headers.get("location");
  if (!locationHeader) {
    throw new Error("TUS upload session did not return a Location URL.");
  }

  const uploadUrl = locationHeader.startsWith("http")
    ? locationHeader
    : `${supabaseUrl.replace(/\/$/, "")}${locationHeader.startsWith("/") ? "" : "/"}${locationHeader}`;

  // 2. Upload 8 MB Chunks with Retry + Speed/ETA tracking
  const CHUNK_SIZE = 8 * 1024 * 1024;
  const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
  let offset = 0;
  const startedAt = Date.now();

  while (offset < file.size) {
    if (signal?.aborted) {
      throw new Error("Upload cancelled");
    }

    const end = Math.min(file.size, offset + CHUNK_SIZE);
    const chunk = file.slice(offset, end);
    const chunkIndex = Math.floor(offset / CHUNK_SIZE) + 1;

    let attempt = 0;
    let uploadedChunk = false;

    while (!uploadedChunk && attempt < 4) {
      try {
        const patchRes = await fetch(uploadUrl, {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            ...(supabaseAnonKey ? { apikey: supabaseAnonKey } : {}),
            "Tus-Resumable": "1.0.0",
            "Upload-Offset": String(offset),
            "Content-Type": "application/offset+octet-stream",
          },
          body: chunk,
          signal,
        });

        if (!patchRes.ok) {
          throw new Error(`Chunk ${chunkIndex}/${totalChunks} failed (${patchRes.status})`);
        }

        const newOffsetHeader = patchRes.headers.get("Upload-Offset") || patchRes.headers.get("upload-offset");
        offset = newOffsetHeader ? Number(newOffsetHeader) : end;
        uploadedChunk = true;
      } catch (err: any) {
        if (signal?.aborted) throw err;
        attempt++;
        if (attempt >= 4) throw err;
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }

    const elapsedSec = Math.max(0.2, (Date.now() - startedAt) / 1000);
    const speed = offset / elapsedSec;
    const remainingBytes = Math.max(0, file.size - offset);
    const eta = speed > 0 ? Math.round(remainingBytes / speed) : 0;
    const pct = Math.min(100, Math.round((offset / file.size) * 100));

    onProgress({
      stage: "uploading",
      percent: pct,
      detail: `Chunk ${chunkIndex}/${totalChunks} · ${formatBytesCompact(speed)}/s · ETA ${eta}s`,
      originalBytes: file.size,
      currentBytes: offset,
      speedBytesPerSec: speed,
      etaSeconds: eta,
    });
  }

  onProgress({
    stage: "finalizing",
    percent: 100,
    detail: "Finalizing CDN URL & thumbnail...",
    originalBytes: file.size,
    currentBytes: file.size,
  });

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
  return data.publicUrl;
}

/**
 * Direct high-speed XMLHttpRequest PUT upload for Cloudflare R2 presigned URLs
 * with live MB/s throughput, percentage, and abort cancellation.
 */
export function uploadFileToPresignedUrl(params: {
  uploadUrl: string;
  file: File;
  onProgress: (snap: UploadProgressSnapshot) => void;
  signal?: AbortSignal;
}): Promise<void> {
  const { uploadUrl, file, onProgress, signal } = params;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const startedAt = Date.now();

    const onAbort = () => {
      xhr.abort();
      reject(new Error("Upload cancelled"));
    };

    if (signal?.aborted) {
      reject(new Error("Upload cancelled"));
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });

    xhr.upload.onprogress = (ev) => {
      if (!ev.lengthComputable) return;
      const elapsedSec = Math.max(0.2, (Date.now() - startedAt) / 1000);
      const speed = ev.loaded / elapsedSec;
      const remaining = Math.max(0, ev.total - ev.loaded);
      const eta = speed > 0 ? Math.round(remaining / speed) : 0;
      const pct = Math.min(100, Math.round((ev.loaded / ev.total) * 100));
      onProgress({
        stage: "uploading",
        percent: pct,
        detail: `Direct R2 · ${formatBytesCompact(speed)}/s · ETA ${eta}s`,
        originalBytes: file.size,
        currentBytes: ev.loaded,
        speedBytesPerSec: speed,
        etaSeconds: eta,
      });
    };

    xhr.onload = () => {
      signal?.removeEventListener("abort", onAbort);
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress({
          stage: "finalizing",
          percent: 100,
          detail: "Upload complete — generating thumbnail...",
          originalBytes: file.size,
          currentBytes: file.size,
        });
        resolve();
      } else {
        reject(new Error(`Direct R2 upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      signal?.removeEventListener("abort", onAbort);
      reject(new Error("Direct R2 network error"));
    };

    xhr.open("PUT", uploadUrl, true);
    xhr.setRequestHeader("Content-Type", file.type || "video/mp4");
    xhr.send(file);
  });
}
