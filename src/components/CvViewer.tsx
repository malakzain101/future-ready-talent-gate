import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, PDFDocumentLoadingTask } from "pdfjs-dist";
import { Button } from "@/components/ui/button";

export function CvViewer({ file, name }: { file: Blob; name: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: PDFDocumentLoadingTask | null = null;
    const objectUrl = URL.createObjectURL(new Blob([file], { type: "application/pdf" }));
    setUrl(objectUrl);
    void (async () => {
      try {
        const [engine, worker, bytes] = await Promise.all([
          import("pdfjs-dist"),
          import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
          file.arrayBuffer(),
        ]);
        engine.GlobalWorkerOptions.workerSrc = worker.default;
        if (cancelled) return;
        loadingTask = engine.getDocument({ data: new Uint8Array(bytes) });
        const document = await loadingTask.promise;
        if (cancelled) return;
        setPdf(document);
      } catch { if (!cancelled) setError(true); }
    })();
    return () => { cancelled = true; URL.revokeObjectURL(objectUrl); if (loadingTask) void loadingTask.destroy(); };
  }, [file]);

  useEffect(() => {
    if (!pdf) return;
    let cancelled = false;
    let render: ReturnType<Awaited<ReturnType<PDFDocumentProxy["getPage"]>>["render"]> | undefined;
    setReady(false);
    void (async () => {
      try {
        const sheet = await pdf.getPage(page);
        if (cancelled || !canvas.current) return;
        const viewport = sheet.getViewport({ scale: 1.5 });
        const context = canvas.current.getContext("2d");
        if (!context) throw new Error("No canvas");
        canvas.current.height = viewport.height;
        canvas.current.width = viewport.width;
        render = sheet.render({ canvas: canvas.current, canvasContext: context, viewport });
        await render.promise;
        if (!cancelled) setReady(true);
      } catch { if (!cancelled) setError(true); }
    })();
    return () => { cancelled = true; render?.cancel(); };
  }, [pdf, page]);

  return <div className="space-y-3">
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" disabled={!pdf || page <= 1} onClick={() => setPage(page - 1)}>Previous page</Button>
      <span className="text-sm" aria-live="polite">Page {page} / {pdf?.numPages ?? "…"}</span>
      <Button variant="outline" disabled={!pdf || page >= pdf.numPages} onClick={() => setPage(page + 1)}>Next page</Button>
      {url && <><Button variant="outline" asChild><a href={url} target="_blank" rel="noreferrer">Open in New Tab</a></Button><Button variant="outline" asChild><a href={url} download={`${name}-CV.pdf`}>Download CV</a></Button></>}
    </div>
    <div className="max-h-[65vh] overflow-auto rounded-md border bg-muted p-2" aria-busy={!ready && !error}>
      {error ? <p role="alert" className="p-4 text-sm">This PDF could not be displayed. Please open it in a new tab or download the original file.</p> : <>
        {!ready && <p role="status" className="p-4 text-sm">Loading CV…</p>}
        <canvas ref={canvas} role="img" aria-label={`CV page ${page}`} className="mx-auto h-auto max-w-full bg-card" hidden={!ready} />
      </>}
    </div>
  </div>;
}