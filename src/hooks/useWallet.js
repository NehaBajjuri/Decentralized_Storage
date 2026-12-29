import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserProvider, formatEther, getAddress } from "ethers";

const SESSION_KEY = "dstore:wallet-connected";

function getEthereum() {
  return typeof window !== "undefined" ? window.ethereum : undefined;
}

function describeError(err) {
  if (err?.code === 4001) return "Connection request was rejected in your wallet.";
  if (err?.code === -32002) return "A connection request is already pending. Open your wallet to continue.";
  return err?.message || "Wallet connection failed.";
}

/**
 * Connects to an injected EIP-1193 wallet (MetaMask, Rabby, Coinbase Wallet extension, ...),
 * keeps account / network in sync with the wallet, and restores the session on reload.
 */
export function useWallet() {
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [balance, setBalance] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState(null);
  // Tracks whether the user wants to be connected, so wallet events after a manual
  // "Disconnect" don't silently reconnect the UI.
  const wantsConnection = useRef(false);

  const hasWallet = Boolean(getEthereum());

  const applyAccounts = useCallback((accounts) => {
    if (Array.isArray(accounts) && accounts.length > 0) {
      setAccount(getAddress(accounts[0]));
    } else {
      wantsConnection.current = false;
      localStorage.removeItem(SESSION_KEY);
      setAccount(null);
      setBalance(null);
    }
  }, []);

  const readChain = useCallback(async () => {
    const eth = getEthereum();
    if (!eth) return;
    const hex = await eth.request({ method: "eth_chainId" });
    setChainId(parseInt(hex, 16));
  }, []);

  const connect = useCallback(async () => {
    const eth = getEthereum();
    if (!eth) {
      setError("No Ethereum wallet detected. Install MetaMask (or another browser wallet) and reload.");
      return;
    }
    setConnecting(true);
    setError(null);
    try {
      const accounts = await eth.request({ method: "eth_requestAccounts" });
      wantsConnection.current = true;
      localStorage.setItem(SESSION_KEY, "1");
      applyAccounts(accounts);
      await readChain();
    } catch (err) {
      setError(describeError(err));
    } finally {
      setConnecting(false);
    }
  }, [applyAccounts, readChain]);

  const disconnect = useCallback(() => {
    wantsConnection.current = false;
    localStorage.removeItem(SESSION_KEY);
    setAccount(null);
    setBalance(null);
    setError(null);
  }, []);

  // Subscribe to wallet events and silently restore a previous session.
  useEffect(() => {
    const eth = getEthereum();
    if (!eth?.on) return undefined;

    const onAccounts = (accounts) => {
      if (wantsConnection.current) applyAccounts(accounts);
    };
    const onChain = (hex) => setChainId(parseInt(hex, 16));

    eth.on("accountsChanged", onAccounts);
    eth.on("chainChanged", onChain);

    if (localStorage.getItem(SESSION_KEY)) {
      eth
        .request({ method: "eth_accounts" }) // does not prompt the user
        .then((accounts) => {
          wantsConnection.current = accounts.length > 0;
          applyAccounts(accounts);
          return accounts.length > 0 ? readChain() : undefined;
        })
        .catch(() => localStorage.removeItem(SESSION_KEY));
    }

    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, [applyAccounts, readChain]);

  // Native-token balance for the connected account on the current network.
  useEffect(() => {
    const eth = getEthereum();
    if (!eth || !account) return undefined;
    let cancelled = false;
    new BrowserProvider(eth)
      .getBalance(account)
      .then((wei) => !cancelled && setBalance(formatEther(wei)))
      .catch(() => !cancelled && setBalance(null));
    return () => {
      cancelled = true;
    };
  }, [account, chainId]);

  return { account, chainId, balance, connecting, error, hasWallet, connect, disconnect };
}
