import React, { useMemo, useState } from "react";
import { formatBytes, formatDate } from "../utils/format";
import { gatewayUrl } from "../services/storage";

const SORTS = {
  newest: (a, b) => b.uploadedAt.localeCompare(a.uploadedAt),
  oldest: (a, b) => a.uploadedAt.localeCompare(b.uploadedAt),
  name: (a, b) => a.name.localeCompare(b.name),
  size: (a, b) => b.size - a.size,
};

function FileList({ files, onRemove }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [copied, setCopied] = useState(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return files
      .filter((f) => !q || f.name.toLowerCase().includes(q) || f.cid.toLowerCase().includes(q))
      .sort(SORTS[sort]);
  }, [files, query, sort]);

  const copy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <section className="card">
      <div className="card-header">
        <h2>My files</h2>
        <div className="toolbar">
          <input
            className="input"
            type="search"
            placeholder="Search by name or CID"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search files"
          />
          <select className="input" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort files">
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="name">Name</option>
            <option value="size">Size</option>
          </select>
        </div>
      </div>

      {files.length === 0 ? (
        <p className="empty">No files yet. Upload something to get started.</p>
      ) : visible.length === 0 ? (
        <p className="empty">No files match “{query}”.</p>
      ) : (
        <ul className="file-list">
          {visible.map((f) => (
            <li key={f.cid} className="file">
              <div className="file-main">
                <a className="file-name" href={gatewayUrl(f.cid)} target="_blank" rel="noopener noreferrer" title={f.name}>
                  {f.name}
                </a>
                <span className="muted">
                  {formatBytes(f.size)} · {formatDate(f.uploadedAt)}
                </span>
                <code className="cid" title={f.sha256 ? `SHA-256: ${f.sha256}` : undefined}>
                  {f.cid}
                </code>
              </div>
              <div className="file-actions">
                <button className="btn btn-small" onClick={() => copy(f.cid, `cid:${f.cid}`)}>
                  {copied === `cid:${f.cid}` ? "Copied!" : "Copy CID"}
                </button>
                <button className="btn btn-small" onClick={() => copy(gatewayUrl(f.cid), `url:${f.cid}`)}>
                  {copied === `url:${f.cid}` ? "Copied!" : "Copy link"}
                </button>
                <button
                  className="btn btn-small btn-danger"
                  onClick={() => {
                    if (window.confirm(`Remove "${f.name}" from your list? The file stays pinned on IPFS.`)) onRemove(f.cid);
                  }}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default FileList;
