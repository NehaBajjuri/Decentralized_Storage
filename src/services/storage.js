// IPFS storage via Pinata (https://pinata.cloud).
//
// NOTE: REACT_APP_* variables are embedded into the client bundle at build time. Anyone who
// loads the deployed site can read REACT_APP_PINATA_JWT. Use a scoped key restricted to
// `pinFileToIPFS`, or put the upload behind a small backend that holds the key.

const PINATA_ENDPOINT = "https://api.pinata.cloud/pinning/pinFileToIPFS";

export const config = {
  pinataJwt: process.env.REACT_APP_PINATA_JWT || "",
  gateway: (process.env.REACT_APP_IPFS_GATEWAY || "https://ipfs.io/ipfs/").replace(/\/?$/, "/"),
  maxFileSize: Number(process.env.REACT_APP_MAX_FILE_SIZE_MB || 100) * 1024 * 1024,
};

export const isStorageConfigured = () => Boolean(config.pinataJwt);

export const gatewayUrl = (cid) => `${config.gateway}${cid}`;

export function validateFile(file, maxSize = config.maxFileSize) {
  if (!file) return "No file selected.";
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > maxSize) {
    return `"${file.name}" is larger than the ${Math.round(maxSize / 1024 / 1024)} MB limit.`;
  }
  return null;
}

/** SHA-256 of the file contents as a hex string, used for duplicate detection and integrity checks. */
export async function sha256(file) {
  if (typeof window === "undefined" || !window.crypto?.subtle) return null; // not available outside secure contexts
  const buffer = await file.arrayBuffer();
  const digest = await window.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Uploads a file to IPFS through Pinata. Uses XHR (not fetch) so upload progress can be reported.
 * Resolves with { cid, size, timestamp }.
 */
export function uploadFile(file, { owner, onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    if (!isStorageConfigured()) {
      reject(new Error("Storage is not configured. Set REACT_APP_PINATA_JWT in your .env file."));
      return;
    }

    const form = new FormData();
    form.append("file", file, file.name);
    form.append(
      "pinataMetadata",
      JSON.stringify({ name: file.name, keyvalues: owner ? { owner: owner.toLowerCase() } : {} })
    );
    form.append("pinataOptions", JSON.stringify({ cidVersion: 1 }));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", PINATA_ENDPOINT);
    xhr.setRequestHeader("Authorization", `Bearer ${config.pinataJwt}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };

    xhr.onload = () => {
      let body = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        /* non-JSON error body */
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.IpfsHash) {
        resolve({ cid: body.IpfsHash, size: body.PinSize ?? file.size, timestamp: body.Timestamp });
      } else if (xhr.status === 401 || xhr.status === 403) {
        reject(new Error("Pinata rejected the API key. Check REACT_APP_PINATA_JWT and its permissions."));
      } else {
        const detail = body?.error?.details || body?.error?.reason || body?.error || xhr.statusText;
        reject(new Error(`Upload failed (${xhr.status}): ${typeof detail === "string" ? detail : "unknown error"}`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading. Check your connection."));
    xhr.onabort = () => reject(new DOMException("Upload cancelled.", "AbortError"));

    if (signal) {
      if (signal.aborted) {
        reject(new DOMException("Upload cancelled.", "AbortError"));
        return;
      }
      signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }

    xhr.send(form);
  });
}
