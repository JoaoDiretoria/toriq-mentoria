"use client";

import * as React from "react";
import { VideoOff } from "lucide-react";

/**
 * ─── PLAYER DE AULA ─────────────────────────────────────────────────────────
 * YouTube/Vimeo → iframe (YouTube retoma via `?start=`); arquivo direto →
 * <video> nativo com retomada por `currentTime` e salvamento da posição no
 * servidor a cada ~15s (throttle) e ao pausar. O aluno fecha a aba no minuto
 * 12 e, no dia seguinte, o player abre no minuto 12.
 */

const INTERVALO_SALVAR_MS = 15_000;

/** Converte a URL do vídeo para o formato de embed do provedor. */
function embedUrl(videoUrl: string, startAt: number): string {
  if (videoUrl.includes("youtube") || videoUrl.includes("youtu.be")) {
    const id =
      videoUrl.match(/[?&]v=([\w-]{6,})/)?.[1] ??
      videoUrl.match(/youtu\.be\/([\w-]{6,})/)?.[1] ??
      videoUrl.match(/embed\/([\w-]{6,})/)?.[1];
    if (id) {
      return `https://www.youtube.com/embed/${id}${
        startAt > 0 ? `?start=${startAt}` : ""
      }`;
    }
    return videoUrl;
  }
  if (videoUrl.includes("vimeo")) {
    const id = videoUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1];
    if (id) return `https://player.vimeo.com/video/${id}`;
    return videoUrl;
  }
  return videoUrl;
}

export function LessonPlayer({
  lessonId,
  videoUrl,
  startAt,
  salvarPosicaoAction,
}: {
  lessonId: string;
  videoUrl: string | null;
  /** Segundo onde o aluno parou na última sessão. */
  startAt: number;
  salvarPosicaoAction: (
    lessonId: string,
    segundo: number
  ) => Promise<{ erro?: string; ok?: boolean }>;
}) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const ultimoSalvoEm = React.useRef(0);

  const salvar = React.useCallback(
    (segundo: number) => {
      ultimoSalvoEm.current = Date.now();
      // fire-and-forget: falha de rede não pode travar a aula
      void salvarPosicaoAction(lessonId, Math.floor(segundo)).catch(() => {});
    },
    [lessonId, salvarPosicaoAction]
  );

  if (!videoUrl) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-card text-muted-foreground">
        <VideoOff className="size-8" />
        <p className="text-sm">Vídeo indisponível para esta aula.</p>
      </div>
    );
  }

  const ehEmbed =
    videoUrl.includes("youtube") ||
    videoUrl.includes("youtu.be") ||
    videoUrl.includes("vimeo");

  if (ehEmbed) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-lg border bg-black">
        <iframe
          src={embedUrl(videoUrl, startAt)}
          title="Player da aula"
          className="size-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-lg border bg-black">
      <video
        ref={videoRef}
        src={videoUrl}
        controls
        className="size-full"
        onLoadedMetadata={() => {
          const video = videoRef.current;
          if (video && startAt > 0 && startAt < video.duration) {
            video.currentTime = startAt;
          }
        }}
        onTimeUpdate={() => {
          const video = videoRef.current;
          if (!video || video.paused) return;
          // Throttle: uma escrita a cada ~15s, não a cada tick do player
          if (Date.now() - ultimoSalvoEm.current >= INTERVALO_SALVAR_MS) {
            salvar(video.currentTime);
          }
        }}
        onPause={() => {
          const video = videoRef.current;
          if (video && !video.ended) salvar(video.currentTime);
        }}
      />
    </div>
  );
}
