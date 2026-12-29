import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import WalletConnect from "./components/WalletConnect";
import FileUpload from "./components/FileUpload";
import FileList from "./components/FileList";
import { useWallet } from "./hooks/useWallet";
import { exportFiles, loadFiles, mergeFiles, parseImport, saveFiles } from "./services/library";
import { formatBytes } from "./utils/format";

function App() {
  const wallet = useWallet();
  const { account } = wallet;
  const [files, setFiles] = useState([]);
  const [message, setMessage] = useState(null); // { type: "error" | "info", text }
  const importRef = useRef(null);
  const accountRef = useRef(account);
  accountRef.current = account;

  // Load the connected wallet's library whenever the account changes.
  useEffect(() => {
    setFiles(loadFiles(account));
  }, [account]);

  useEffect(() => {
    if (wallet.error) setMessage({ type: "error", text: wallet.error });
  }, [wallet.error]);

  // All mutations go through here so state and localStorage stay in sync.
  const updateFiles = useCallback(
    (fn) => {
      setFiles((prev) => {
        const next = fn(prev);
        saveFiles(account, next);
        return next;
      });
    },
    [account]
  );

  const addFile = useCallback(
    (record, owner) => {
      // An upload can finish after the user switched accounts: file it under the wallet that started it.
      if (owner && owner.toLowerCase() !== accountRef.current?.toLowerCase()) {
        saveFiles(owner, mergeFiles(loadFiles(owner), [record]));
        return;
      }
      updateFiles((prev) => mergeFiles(prev, [record]));
    },
    [updateFiles]
  );
  const removeFile = useCallback((cid) => updateFiles((prev) => prev.filter((f) => f.cid !== cid)), [updateFiles]);

  const handleExport = () => {
    const blob = new Blob([exportFiles(account, files)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `decentralized-cloud-${account.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const records = parseImport(await file.text());
      const before = files.length;
      const merged = mergeFiles(files, records);
      updateFiles(() => merged);
      setMessage({ type: "info", text: `Imported ${merged.length - before} new file(s).` });
    } catch (err) {
      setMessage({ type: "error", text: `Import failed: ${err.message}` });
    }
  };

  const totalSize = files.reduce((sum, f) => sum + f.size, 0);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">◆</span> Decentralized Cloud
        </div>
        <WalletConnect wallet={wallet} />
      </header>

      <main className="container">
        {message && (
          <div className={`notice notice-${message.type}`} role="alert">
            <span>{message.text}</span>
            <button className="notice-close" onClick={() => setMessage(null)} aria-label="Dismiss">
              ×
            </button>
          </div>
        )}

        {!account ? (
          <section className="hero">
            <h1>Your files, on IPFS, tied to your wallet.</h1>
            <p className="muted">
              Connect an Ethereum wallet to upload files to the InterPlanetary File System. Every upload gets a
              content identifier (CID) that anyone can use to fetch the exact same bytes, from any IPFS gateway.
            </p>
            <ul className="features">
              <li>
                <strong>Content-addressed</strong>
                <span>Files are identified by their hash, not a server location.</span>
              </li>
              <li>
                <strong>Wallet-based identity</strong>
                <span>No accounts or passwords. Your address is your login.</span>
              </li>
              <li>
                <strong>Portable library</strong>
                <span>Export your file list and import it on any device.</span>
              </li>
            </ul>
          </section>
        ) : (
          <>
            <section className="stats">
              <div className="stat">
                <span className="stat-value">{files.length}</span>
                <span className="muted">files</span>
              </div>
              <div className="stat">
                <span className="stat-value">{formatBytes(totalSize)}</span>
                <span className="muted">stored</span>
              </div>
              <div className="stat-actions">
                <button className="btn btn-ghost" onClick={handleExport} disabled={files.length === 0}>
                  Export list
                </button>
                <button className="btn btn-ghost" onClick={() => importRef.current?.click()}>
                  Import list
                </button>
                <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={handleImport} />
              </div>
            </section>
            <FileUpload owner={account} existingFiles={files} onUploaded={addFile} />
            <FileList files={files} onRemove={removeFile} />
          </>
        )}
      </main>

      <footer className="footer muted">Files are public on IPFS. Don't upload anything you want to keep private.</footer>
    </div>
  );
}

export default App;
