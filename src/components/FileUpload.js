import React, { useRef, useState } from "react";
import { formatBytes } from "../utils/format";
import { config, isStorageConfigured, sha256, uploadFile, validateFile } from "../services/storage";

let nextId = 0;

/**
 * Drag-and-drop / picker upload area. Uploads files one at a time and reports each
 * successful upload through onUploaded(record).
 */
function FileUpload({ owner, existingFiles, onUploaded }) {
  const [queue, setQueue] = useState([]); // { id, name, size, progress, status, message }
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const busy = queue.some((q) => q.status === "uploading" || q.status === "queued");
  const configured = isStorageConfigured();

  const update = (id, patch) => setQueue((q) => q.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const processFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    const items = files.map((file) => {
      const error = validateFile(file);
      return {
        id: ++nextId,
        file,
        name: file.name,
        size: file.size,
        progress: 0,
        status: error ? "error" : "queued",
        message: error,
      };
    });
    setQueue((q) => [...items, ...q.filter((i) => i.status === "uploading" || i.status === "queued")]);

    // Hashes of files already in the library plus those uploaded in this batch.
    const knownHashes = new Set(existingFiles.map((f) => f.sha256).filter(Boolean));

    for (const item of items) {
      if (item.status !== "queued") continue;
      const controller = new AbortController();
      abortRef.current = controller;
      update(item.id, { status: "uploading" });
      try {
        const hash = await sha256(item.file);
        if (hash && knownHashes.has(hash)) {
          update(item.id, { status: "skipped", message: "Already in your library" });
          continue;
        }
        const result = await uploadFile(item.file, {
          owner,
          signal: controller.signal,
          onProgress: (progress) => update(item.id, { progress }),
        });
        if (hash) knownHashes.add(hash);
        onUploaded({
          cid: result.cid,
          name: item.name,
          size: item.size,
          type: item.file.type,
          sha256: hash,
          uploadedAt: new Date().toISOString(),
        }, owner);
        update(item.id, { status: "done", progress: 100, message: result.cid });
      } catch (err) {
        update(item.id, {
          status: err.name === "AbortError" ? "cancelled" : "error",
          message: err.message,
        });
      }
    }
    abortRef.current = null;
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (!busy && configured) processFiles(e.dataTransfer.files);
  };

  return (
    <section className="card">
      <h2>Upload files</h2>
      {!configured && (
        <div className="notice notice-warn">
          <span>
            Storage is not configured. Copy <code>.env.example</code> to <code>.env</code>, set{" "}
            <code>REACT_APP_PINATA_JWT</code>, and restart the dev server.
          </span>
        </div>
      )}
      <div
        className={`dropzone${dragging ? " dragging" : ""}${!configured || busy ? " disabled" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => configured && !busy && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-disabled={!configured || busy}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && configured && !busy) inputRef.current?.click();
        }}
      >
        <p className="dropzone-title">{busy ? "Uploading…" : "Drop files here or click to browse"}</p>
        <p className="muted">Max {formatBytes(config.maxFileSize)} per file · stored on IPFS</p>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          data-testid="file-input"
          onChange={(e) => {
            processFiles(e.target.files);
            e.target.value = ""; // allow picking the same file again
          }}
        />
      </div>

      {queue.length > 0 && (
        <ul className="queue">
          {queue.map((item) => (
            <li key={item.id} className={`queue-item status-${item.status}`}>
              <div className="queue-row">
                <span className="queue-name" title={item.name}>
                  {item.name}
                </span>
                <span className="muted">{formatBytes(item.size)}</span>
                <span className="queue-status">{item.status === "uploading" ? `${item.progress}%` : item.status}</span>
              </div>
              {item.status === "uploading" && (
                <div className="progress">
                  <div className="progress-bar" style={{ width: `${item.progress}%` }} />
                </div>
              )}
              {item.message && item.status !== "done" && <p className="queue-message">{item.message}</p>}
            </li>
          ))}
        </ul>
      )}
      <div className="row-actions">
        {busy && (
          <button className="btn btn-ghost" onClick={() => abortRef.current?.abort()}>
            Cancel current upload
          </button>
        )}
        {!busy && queue.length > 0 && (
          <button className="btn btn-ghost" onClick={() => setQueue([])}>
            Clear list
          </button>
        )}
      </div>
    </section>
  );
}

export default FileUpload;
