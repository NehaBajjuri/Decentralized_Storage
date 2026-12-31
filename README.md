# Decentralized Cloud

A browser app for storing files on **IPFS**, with your **Ethereum wallet** as your login. Connect a wallet, drop in files, and each one gets a content identifier (CID) that anyone can use to fetch it from an IPFS gateway.

![React](https://img.shields.io/badge/React-19-61dafb) ![ethers](https://img.shields.io/badge/ethers.js-6-2535a0) ![IPFS](https://img.shields.io/badge/storage-IPFS%20%2F%20Pinata-65c2cb) ![License](https://img.shields.io/badge/license-MIT-green)

> **Files are public.** Anyone with a CID can download the file, so don't upload anything private. See [Security and limitations](#security-and-limitations).

## Contents

- [What it does](#what-it-does)
- [What it costs](#what-it-costs)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Using the app](#using-the-app)
- [Architecture](#architecture)
- [What each part does](#what-each-part-does)
- [How it flows](#how-it-flows)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Deployment](#deployment)
- [Security and limitations](#security-and-limitations)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)

## What it does

With ordinary cloud storage, a file lives at a location one company controls. On IPFS, a file is addressed by a CID derived from its content, so any gateway can serve it and changed content gets a different CID.

This project puts a simple interface on top of that. It has no backend of its own and no smart contract: all of its code runs in the browser.

| Area | Features |
|---|---|
| **Wallet** | Connect an injected wallet such as MetaMask, see your network and balance, and stay connected after a reload. Account and network changes appear immediately. |
| **Upload** | Drag and drop or pick multiple files, with progress bars and a cancel button. Empty, oversized and duplicate files are not uploaded. |
| **Library** | Each wallet address has its own file list. Search, sort, open, copy the CID or link, and remove entries. |
| **Portability** | Export the list as JSON and import it in another browser. |

## What it costs

The app is free to run. It's open source, connecting a wallet costs nothing, and it never sends a transaction, so there are **no gas fees** and you don't need any ETH.

Uploads use your own Pinata account. Pinata's [free plan](https://pinata.cloud/pricing) listed these limits in December 2026:

| Storage | Files | Bandwidth | Requests |
|---|---|---|---|
| 1 GB | 500 | 10 GB | 10,000 |

## Tech stack

| Purpose | Technology |
|---|---|
| UI | React 19, function components and hooks |
| Build tooling | Create React App (`react-scripts` 5) |
| Wallet | Injected EIP-1193 provider (`window.ethereum`) and ethers.js 6 |
| File storage | IPFS, pinned through the Pinata API |
| File list storage | Browser `localStorage` |
| Duplicate detection | SHA-256 from the Web Crypto API |
| Styling | Plain CSS |
| Testing | Jest and React Testing Library |

## Getting started

### Step 1: Install the prerequisites

- [Node.js](https://nodejs.org) 18 or later, which includes npm
- [Git](https://git-scm.com)
- A browser wallet such as [MetaMask](https://metamask.io/download/), with an account created in it

Check that Node.js and npm work:

```bash
node -v
npm -v
```

### Step 2: Get the code

```bash
git clone https://github.com/NehaBajjuri/Decentralized_Storage.git
cd Decentralized_Storage
npm install
```

### Step 3: Create a Pinata API key

You need this only for uploads. Without it, you can still connect a wallet and manage or import a list.

1. Sign up at [app.pinata.cloud](https://app.pinata.cloud).
2. Open **API Keys** in the sidebar and click **New Key**.
3. Don't choose an admin key. Select only the `pinFileToIPFS` endpoint, then name the key.
4. Click **Create Key** and copy the **JWT**. Pinata shows it only once.

### Step 4: Configure the app

Copy the example file. This works in PowerShell, macOS and Linux:

```bash
cp .env.example .env
```

Open `.env` and paste your JWT after `REACT_APP_PINATA_JWT=`. Git ignores this file, so your key won't be committed.

| Variable | Required | Default | Description |
|---|---|---|---|
| `REACT_APP_PINATA_JWT` | For uploads | None | The JWT from step 3 |
| `REACT_APP_IPFS_GATEWAY` | No | `https://ipfs.io/ipfs/` | Gateway for file links. Must end with `/ipfs/`. |
| `REACT_APP_MAX_FILE_SIZE_MB` | No | `100` | Size limit per file, in MB |

### Step 5: Start the app

```bash
npm start
```

Open <http://localhost:3000> in the browser that has your wallet. Restart the server whenever you change `.env`.

### Commands

| Command | What it does |
|---|---|
| `npm start` | Starts the development server |
| `npm test` | Runs tests in watch mode |
| `npm run build` | Creates a production build in `build/` |

## Using the app

1. **Connect.** Click **Connect Wallet** and approve the request. Your network, balance and address appear at the top.
2. **Upload.** Drop files on the upload area, or click it to browse. Each file shows its own progress.
3. **Find a file.** Search **My files** by name or CID, or sort by date, name or size.
4. **Open or share.** Click a name to open the file, or use **Copy link** or **Copy CID** to share it.
5. **Back up your list.** Click **Export list** to save it as JSON. Use **Import list** to load it in another browser.
6. **Remove.** This takes the file off your list. It stays pinned on IPFS.
7. **Disconnect.** This ends the session in the app. Your list is still there when you reconnect.

## Architecture

The app has three layers, all in the browser. Components draw the interface, `App.js` holds the state, and the hook and services talk to everything outside.

```mermaid
flowchart TB
    User(["User"])

    subgraph Browser["Browser"]
        subgraph Components["Components"]
            WC["WalletConnect"]
            FU["FileUpload"]
            FL["FileList"]
        end
        App["App.js<br/>file list and messages"]
        subgraph Logic["Hook and services"]
            UW["useWallet"]
            ST["storage.js"]
            LB["library.js"]
        end
        LS[("localStorage")]
    end

    Wallet["Wallet extension"]
    Chain[("Ethereum network")]
    Pinata["Pinata API"]
    IPFS[("IPFS")]
    Gateway["IPFS gateway"]

    User --> Components
    App --> Components
    App --> UW
    App --> LB
    FU --> ST
    FL -->|"builds links"| ST
    UW <-->|"accounts, network, balance"| Wallet
    Wallet --> Chain
    UW -->|"session flag"| LS
    LB <-->|"file list"| LS
    ST -->|"upload over HTTPS"| Pinata
    Pinata -->|"pins"| IPFS
    FL -->|"open file"| Gateway
    Gateway -->|"fetches"| IPFS
```

### What is stored where

| Data | Location | Notes |
|---|---|---|
| File contents | IPFS | Pinned by the Pinata account that owns the JWT |
| File name and owner address | Pinata | Sent as metadata with each upload |
| File list | `localStorage`, key `dstore:files:<lowercase address>` | One list per wallet, in this browser only |
| Session flag | `localStorage`, key `dstore:wallet-connected` | Lets the app reconnect after a reload |
| Private keys | Your wallet | The app never sees them |

Nothing is written to a blockchain. Each entry in the file list looks like this:

```json
{
  "cid": "bafy...",
  "name": "report.pdf",
  "size": 2048,
  "type": "application/pdf",
  "sha256": "9f86d0...",
  "uploadedAt": "2026-01-02T00:00:00.000Z"
}
```

## What each part does

### Components

| Component | What it does |
|---|---|
| [`App.js`](src/App.js) | The root component. Loads the list when the account changes, saves every change to it, shows messages and totals, and handles import and export. |
| [`WalletConnect.js`](src/components/WalletConnect.js) | Shows **Connect Wallet**, or **Install MetaMask** if there is no wallet. Once connected, shows the network, balance, address and **Disconnect**. |
| [`FileUpload.js`](src/components/FileUpload.js) | Provides the drop zone and upload queue. Uploads one file at a time, skips duplicates, and shows progress, errors and cancellation. |
| [`FileList.js`](src/components/FileList.js) | Shows the files with search and sorting, plus the open, copy and remove actions. |

### Hook

| Hook | What it does |
|---|---|
| [`useWallet.js`](src/hooks/useWallet.js) | Connects and disconnects, restores the session after a reload, follows account and network changes, reads the balance, and turns common wallet errors into readable messages. |

### Services and utilities

| File | What it does |
|---|---|
| [`storage.js`](src/services/storage.js) | Reads the settings, checks file sizes, computes SHA-256 hashes, uploads to Pinata with progress, and builds gateway links. |
| [`library.js`](src/services/library.js) | Loads and saves each wallet's list, merges entries without repeating a CID, and creates and checks export files. |
| [`format.js`](src/utils/format.js) | Formats sizes, dates and addresses, and maps chain IDs to network names and currency symbols. |

### External services

| Service | Role |
|---|---|
| **Wallet extension** | Supplies your address, network and balance, and asks you to approve the connection. |
| **Pinata** | Receives uploads, adds them to IPFS and keeps them pinned so they stay available. |
| **IPFS** | The peer-to-peer network that stores files and finds them by CID. |
| **IPFS gateway** | Serves IPFS files over ordinary HTTPS, so links open in any browser. |

## How it flows

### Connecting a wallet

```mermaid
sequenceDiagram
    actor User
    participant App
    participant Wallet
    participant LS as localStorage

    User->>App: Click Connect Wallet
    App->>Wallet: eth_requestAccounts
    Wallet->>User: Ask for approval
    alt Approved
        Wallet-->>App: Account address
        App->>LS: Save session flag
        App->>LS: Load this address's file list
        App->>Wallet: Read network and balance
        App-->>User: Show wallet details and files
    else Rejected
        Wallet-->>App: Error 4001
        App-->>User: Show message
    end
```

After a reload, the app sees the session flag and calls `eth_accounts`, which restores the connection without a prompt. If you switch accounts in the wallet, the app loads that account's list.

### Uploading files

```mermaid
sequenceDiagram
    actor User
    participant App
    participant Pinata
    participant IPFS
    participant LS as localStorage

    User->>App: Drop or choose files
    App->>App: Reject empty and oversized files
    loop Each valid file, one at a time
        App->>App: Compute SHA-256
        alt Already in the library
            App-->>User: Skipped
        else New file
            App->>Pinata: Send file, name and owner address
            Pinata->>IPFS: Pin file
            Pinata-->>App: CID
            App->>LS: Save entry
            App-->>User: Done
        end
    end
```

- If one file fails or is cancelled, the rest of the queue continues.
- If you switch accounts during an upload, the file is saved to the list of the wallet that started it.

### Opening and sharing

```mermaid
flowchart LR
    A["Copy link or click a file"] --> B["Gateway URL + CID"]
    B --> C["IPFS gateway"]
    C --> D[("IPFS")]
    D --> E["File opens in the browser"]
```

A link looks like `https://ipfs.io/ipfs/bafy...`. The recipient needs neither a wallet nor this app.

### Moving your list to another browser

```mermaid
flowchart LR
    A["Export list"] --> B["JSON file"]
    B --> C["Import list in the other browser"]
    C --> D["Check entries"]
    D --> E["Merge, skipping known CIDs"]
    E --> F[("localStorage")]
```

Only the list moves, because the files are already on IPFS. Imported entries go to whichever wallet is connected.

## Project structure

```text
├── .env.example              # Configuration template
├── public/                   # HTML page, icons and manifest
└── src/
    ├── App.js                # Layout, file list state, import and export
    ├── App.css               # Styles
    ├── components/
    │   ├── WalletConnect.js  # Connect button and wallet details
    │   ├── FileUpload.js     # Drop zone, upload queue and progress
    │   └── FileList.js       # Search, sort and file actions
    ├── hooks/
    │   └── useWallet.js      # Wallet connection and events
    ├── services/
    │   ├── storage.js        # Pinata upload, validation and hashing
    │   └── library.js        # File list in localStorage
    └── utils/
        └── format.js         # Sizes, dates, addresses and network names
```

Tests are in `*.test.js` files next to the code.

## Testing

Run all tests once:

```bash
npm test -- --watchAll=false
```

The 12 tests cover wallet connection and disconnection, the file list, import and export, formatting and file validation. The wallet is mocked, and uploads to Pinata are not covered.

## Deployment

`npm run build` produces a static site that any static host can serve. Set the `REACT_APP_*` variables before building, because they are compiled in. Serve the site over HTTPS, since hashing and clipboard access need a secure context.

**Read the first point below before deploying publicly.**

## Security and limitations

- **The Pinata JWT is exposed.** It is compiled into the JavaScript, so any visitor can read it. For a public site, move uploads behind a small backend that holds the key.
- **Files are public and unencrypted.** Encrypt private data before uploading it.
- **Removing a file doesn't delete it.** It only leaves your list. Unpin it in the Pinata dashboard, though other IPFS nodes may still have copies.
- **Files last only while pinned.** If nobody pins a file, IPFS nodes can drop it.
- **The list exists in one browser.** Clearing site data erases it, so export a backup with **Export list**.
- **The wallet is an identifier, not access control.** The app never asks for a signature to prove ownership.

## Troubleshooting

| Problem | Fix |
|---|---|
| **Install MetaMask** appears instead of **Connect Wallet** | Install or enable a wallet extension, then reload. |
| "A connection request is already pending" | Open the wallet extension and finish the earlier request. |
| "Storage is not configured" | Set `REACT_APP_PINATA_JWT` in `.env` and restart the server. |
| "Pinata rejected the API key" | Check that the JWT is valid and allows `pinFileToIPFS`. |
| A new file is slow to open | Public gateways can take time to find it. Try a dedicated Pinata gateway. |

## Roadmap

- Encrypt files in the browser before upload
- Move uploads behind a backend so the key stays private
- Store the file list on chain so it follows the wallet
- Unpin files from the app
- Add file previews and folders

## License

[MIT](LICENSE) © 2025 NehaBajjuri
