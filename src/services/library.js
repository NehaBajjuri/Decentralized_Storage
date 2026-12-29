// The per-wallet file index (CID + metadata), kept in localStorage.
// Files live on IPFS; this is only the list of what each wallet uploaded from this browser.

const keyFor = (address) => `dstore:files:${address.toLowerCase()}`;

function isValidRecord(r) {
  return (
    r &&
    typeof r.cid === "string" &&
    r.cid.length > 0 &&
    typeof r.name === "string" &&
    Number.isFinite(r.size)
  );
}

function normalize(r) {
  return {
    cid: r.cid,
    name: r.name,
    size: r.size,
    type: typeof r.type === "string" ? r.type : "",
    sha256: typeof r.sha256 === "string" ? r.sha256 : null,
    uploadedAt: typeof r.uploadedAt === "string" ? r.uploadedAt : new Date().toISOString(),
  };
}

export function loadFiles(address) {
  if (!address) return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(keyFor(address)) || "[]");
    return Array.isArray(parsed) ? parsed.filter(isValidRecord).map(normalize) : [];
  } catch {
    return [];
  }
}

export function saveFiles(address, files) {
  if (!address) return;
  localStorage.setItem(keyFor(address), JSON.stringify(files));
}

/** Merges records into a list, de-duplicating by CID (existing entries win). Newest first. */
export function mergeFiles(existing, incoming) {
  const seen = new Set(existing.map((f) => f.cid));
  const added = incoming.filter(isValidRecord).map(normalize).filter((f) => {
    if (seen.has(f.cid)) return false;
    seen.add(f.cid);
    return true;
  });
  return [...added, ...existing].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export function exportFiles(address, files) {
  return JSON.stringify({ app: "decentralized-cloud", version: 1, owner: address, files }, null, 2);
}

/** Parses an export (or a bare array of records). Throws on invalid input. */
export function parseImport(text) {
  const data = JSON.parse(text);
  const files = Array.isArray(data) ? data : data?.files;
  if (!Array.isArray(files)) throw new Error("File does not contain a list of files.");
  const valid = files.filter(isValidRecord);
  if (files.length > 0 && valid.length === 0) throw new Error("No valid file records found.");
  return valid.map(normalize);
}
