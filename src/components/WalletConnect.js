import React, { useState } from "react";
import { chainName, nativeSymbol, shortenAddress } from "../utils/format";

function WalletConnect({ wallet }) {
  const { account, chainId, balance, connecting, hasWallet, connect, disconnect } = wallet;
  const [copied, setCopied] = useState(false);

  if (!account) {
    return (
      <div className="wallet">
        {hasWallet ? (
          <button className="btn btn-primary" onClick={connect} disabled={connecting}>
            {connecting ? "Connecting…" : "Connect Wallet"}
          </button>
        ) : (
          <a className="btn btn-primary" href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer">
            Install MetaMask
          </a>
        )}
      </div>
    );
  }

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(account);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="wallet wallet-connected">
      <span className="chip" title={`Chain ID ${chainId ?? "?"}`}>
        <span className="dot" /> {chainName(chainId)}
      </span>
      {balance != null && <span className="chip">{Number(balance).toFixed(4)} {nativeSymbol(chainId)}</span>}
      <button className="chip chip-button" onClick={copyAddress} title={account}>
        {copied ? "Copied!" : shortenAddress(account)}
      </button>
      <button className="btn btn-ghost" onClick={disconnect}>
        Disconnect
      </button>
    </div>
  );
}

export default WalletConnect;
