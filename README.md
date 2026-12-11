# Decentralized Cloud

A web app for storing files on **IPFS** (the InterPlanetary File System) using your **Ethereum wallet** as your identity. There are no accounts and no passwords: connect MetaMask, drop in files, and every upload gets a permanent content identifier (CID) that anyone can use to fetch the same bytes from any IPFS gateway.

![React](https://img.shields.io/badge/React-19-61dafb) ![ethers](https://img.shields.io/badge/ethers.js-6-2535a0) ![IPFS](https://img.shields.io/badge/storage-IPFS%20%2F%20Pinata-65c2cb) ![License](https://img.shields.io/badge/license-MIT-green)

---

## Features

### Wallet
- **Connect with any injected wallet** (MetaMask, Rabby, Coinbase Wallet extension, Brave Wallet, …) through the standard EIP-1193 `window.ethereum` API.
- **Session restore.** If you were connected, a page reload reconnects you silently, without a new wallet prompt.
- **Live sync with the wallet.** Switching accounts or networks in the wallet updates the app immediately.
- **Network and balance display.** Shows the current chain (Ethereum, Sepolia, Polygon, Base, Arbitrum, Optimism, …) and your native-token balance.
- **Copy address** in one click, and **Disconnect**.
- **Clear error messages** for a rejected request, a request already pending, or no wallet installed (an *Install MetaMask* link appears instead of the button).

### Uploads
- **Drag-and-drop or file picker**, with multiple files at once.
- **Per-file progress bars** and a **Cancel** button for the upload in progress.
- **Validation:** empty files and files over the size limit (100 MB by default, configurable) are rejected before any upload starts.
- **Duplicate detection:** each file is hashed with SHA-256 in the browser, and a file already in your library is skipped instead of uploaded again.
- **CIDv1** content identifiers, pinned on IPFS through [Pinata](https://pinata.cloud) and tagged with the uploader's wallet address.

### File library
- **Per-wallet file list.** Each connected address has its own library.
- **Search** by file name or CID; **sort** by newest, oldest, name or size.
- **Open** any file through an IPFS gateway, or **copy its CID** or **copy a shareable link**.
- **Remove** entries from your list (with a confirmation). The file itself stays pinned on IPFS.
- **Stats:** file count and total size stored.
- **Export / Import** the library as JSON to move it to another browser or device. Imports are merged and de-duplicated by CID.

---

## Tech stack

| Layer | Technology |
|---|---|
| UI framework | [React 19](https://react.dev) (function components and hooks) |
| Build tooling | [Create React App](https://create-react-app.dev) (`react-scripts` 5, webpack 5, Babel, ESLint) |
| Wallet / blockchain | [ethers.js v6](https://docs.ethers.org/v6/) on top of the EIP-1193 injected provider (`window.ethereum`) |
| Storage | [IPFS](https://ipfs.tech) via the [Pinata pinning API](https://docs.pinata.cloud) (`pinFileToIPFS`) |
| Library persistence | Browser `localStorage`, keyed by wallet address |
| Hashing | Web Crypto API (`crypto.subtle.digest('SHA-256')`) |
| Styling | Plain CSS with custom properties (dark theme, responsive) |
| Testing | [Jest](https://jestjs.io) and [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) |

---

## Getting started

### Prerequisites
- **Node.js 18+** and npm
- A browser wallet such as [MetaMask](https://metamask.io/download/)
- A free [Pinata](https://app.pinata.cloud) account, for uploads

### 1. Install

```bash
git clone https://github.com/NehaBajjuri/Decentralized_Storage.git
cd Decentralized_Storage
npm install
```

### 2. Configure

```bash
cp .env.example .env
```

Edit `.env`:

| Variable | Required | Default | Description |
|---|---|---|---|
| `REACT_APP_PINATA_JWT` | yes, for uploads | — | Pinata API JWT. Create a **scoped** key with only the `pinFileToIPFS` permission. |
| `REACT_APP_IPFS_GATEWAY` | no | `https://ipfs.io/ipfs/` | Gateway used to build file links. Your dedicated Pinata gateway is faster. |
| `REACT_APP_MAX_FILE_SIZE_MB` | no | `100` | Per-file upload limit, in MB. |

Without a JWT the app still runs: you can connect a wallet and manage or import your library, but uploading is disabled and a notice explains what to set.

### 3. Run

```bash
npm start        # dev server at http://localhost:3000
npm test         # run the test suite in watch mode
npm run build    # production build in ./build
```

---

## How it works

```
 ┌──────────────┐  eth_requestAccounts   ┌─────────────────┐
 │   Browser    │ ─────────────────────▶ │ Wallet (MetaMask)│
 │  React app   │ ◀── account, chainId ─ └─────────────────┘
 │              │
 │  SHA-256 ──▶ duplicate check
 │              │   POST /pinning/pinFileToIPFS   ┌────────┐      ┌──────────┐
 │              │ ──────────────────────────────▶ │ Pinata │ ───▶ │   IPFS   │
 │              │ ◀──────────── CID ───────────── └────────┘      └──────────┘
 │              │                                                      ▲
 │ localStorage │  { cid, name, size, sha256, uploadedAt } per wallet  │
 └──────────────┘                                                      │
        └────────── open / share: https://<gateway>/ipfs/<CID> ────────┘
```

1. **Connect:** the app asks the injected wallet for an account and listens for `accountsChanged` and `chainChanged`.
2. **Upload:** each file is validated, hashed locally, and sent to Pinata with an XHR request (so progress can be reported). Pinata pins it on IPFS and returns the CID.
3. **Record:** the CID and its metadata are saved in `localStorage` under `dstore:files:<address>`.
4. **Retrieve:** any IPFS gateway serves the file at `/ipfs/<CID>`. Because the CID is the hash of the content, the bytes can't be changed without changing the CID.

---

## Project structure

```
src/
├── App.js                    # Layout, library state, export/import
├── App.css                   # Styles
├── components/
│   ├── WalletConnect.js      # Connect button / network, balance, address chips
│   ├── FileUpload.js         # Drop zone, upload queue, progress, cancel
│   └── FileList.js           # Search, sort, copy, open, remove
├── hooks/
│   └── useWallet.js          # EIP-1193 connection, events, session restore, balance
├── services/
│   ├── storage.js            # Pinata upload, validation, SHA-256, gateway URLs
│   └── library.js            # Per-wallet file index in localStorage
└── utils/
    └── format.js             # Byte, date, address and chain-name formatting
```

---

## Testing

```bash
CI=true npm test -- --watchAll=false
```

12 tests across 3 suites cover:
- wallet connect, rejection errors, and that **Disconnect** isn't undone by later wallet events
- loading, searching and removing library entries
- library storage: corrupt-data recovery, CID de-duplication, import/export validation
- formatting helpers and file validation

---

## Changes in this revision

**Bugs fixed**
- The `WalletConnect` component was never rendered. `App.js` was still the Create React App placeholder.
- The component used Tailwind CSS classes, but Tailwind was never installed, so the classes did nothing.
- The file was named `walletConnect.js`, which doesn't follow the PascalCase convention for React components. Renamed to `WalletConnect.js`.
- The deprecated `web3modal` v1 package was removed. It is unmaintained, pulls in a large dependency tree, and only the injected provider was used anyway.
- Connection errors were only logged to the console. The user now sees a message.
- Nothing listened for account or network changes, so the UI showed a stale address after the user switched accounts.
- There was no way to disconnect, and the connection was lost on every page reload.
- There was no handling for browsers without a wallet.
- The page title, description and PWA manifest still said "React App".
- The only test checked for the "Learn React" link.
- `README.md` had been removed in the last merge.

**Features added:** everything listed under [Features](#features).

---

## Known limitations and security notes

- **IPFS is public.** Anyone with a CID can download the file. Don't upload private data without encrypting it first.
- **The Pinata JWT is visible to every visitor of a deployed build.** `REACT_APP_*` variables are compiled into the JavaScript bundle. For anything beyond local or personal use, use a key scoped to `pinFileToIPFS` only, with a usage limit, or move uploads behind a small backend or serverless function that holds the key.
- **The library is per-browser.** The file index is stored in `localStorage`, not on chain. Use *Export list* / *Import list* to move it between devices.
- **Removing a file only removes it from your list.** The file stays pinned on Pinata. Unpin it from the Pinata dashboard to stop paying for its storage.
- **Wallet ownership isn't verified by a signature.** The app trusts the address the wallet reports, and nothing is written on chain.

## Roadmap ideas

- Client-side encryption (AES-GCM) before upload, with the key derived from a wallet signature
- An on-chain registry contract, so the file index follows the wallet across devices
- A serverless upload proxy, so the Pinata key never reaches the browser
- Unpinning from the app
- File previews (images, PDFs) and folders

---

## License

[MIT](LICENSE) © 2025 NehaBajjuri
