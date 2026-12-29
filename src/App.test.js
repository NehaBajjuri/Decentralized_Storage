import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "./App";

const ADDRESS = "0x1234567890abcdef1234567890abcdef12345678";

function mockWallet(overrides = {}) {
  const listeners = {};
  window.ethereum = {
    request: jest.fn(async ({ method }) => {
      if (method === "eth_requestAccounts" || method === "eth_accounts") return [ADDRESS];
      if (method === "eth_chainId") return "0xaa36a7"; // Sepolia
      if (method === "eth_getBalance") return "0xde0b6b3a7640000"; // 1 ETH
      if (method === "eth_blockNumber") return "0x1";
      throw new Error(`unexpected ${method}`);
    }),
    on: jest.fn((event, cb) => {
      listeners[event] = cb;
    }),
    removeListener: jest.fn(),
    ...overrides,
  };
  return listeners;
}

afterEach(() => {
  delete window.ethereum;
  localStorage.clear();
});

test("shows install prompt when no wallet is present", () => {
  render(<App />);
  expect(screen.getByText(/install metamask/i)).toBeInTheDocument();
  expect(screen.getByText(/your files, on ipfs/i)).toBeInTheDocument();
});

test("connects a wallet and shows the network and library", async () => {
  mockWallet();
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /connect wallet/i }));
  expect(await screen.findByText("Sepolia")).toBeInTheDocument();
  expect(screen.getByText("0x1234…5678")).toBeInTheDocument();
  expect(screen.getByText(/no files yet/i)).toBeInTheDocument();
  expect(screen.getByText(/storage is not configured/i)).toBeInTheDocument();
});

test("shows a friendly error when the user rejects the connection", async () => {
  mockWallet({ request: jest.fn().mockRejectedValue({ code: 4001 }) });
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /connect wallet/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/rejected/i);
});

test("loads the stored library for the connected account and removes files", async () => {
  mockWallet();
  localStorage.setItem(
    `dstore:files:${ADDRESS}`,
    JSON.stringify([
      { cid: "bafyone", name: "report.pdf", size: 2048, uploadedAt: "2026-01-02T00:00:00.000Z" },
      { cid: "bafytwo", name: "photo.png", size: 1024, uploadedAt: "2026-01-01T00:00:00.000Z" },
    ])
  );
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /connect wallet/i }));
  expect(await screen.findByText("report.pdf")).toBeInTheDocument();
  expect(screen.getByText("3.00 KB")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/search files/i), { target: { value: "photo" } });
  expect(screen.queryByText("report.pdf")).not.toBeInTheDocument();

  window.confirm = jest.fn(() => true);
  fireEvent.click(screen.getByRole("button", { name: /remove/i }));
  await waitFor(() => expect(screen.queryByText("photo.png")).not.toBeInTheDocument());
  expect(JSON.parse(localStorage.getItem(`dstore:files:${ADDRESS}`))).toHaveLength(1);
});

test("disconnect is not undone by later wallet events", async () => {
  const listeners = mockWallet();
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: /connect wallet/i }));
  await screen.findByText("Sepolia");
  fireEvent.click(screen.getByRole("button", { name: /disconnect/i }));
  act(() => listeners.accountsChanged([ADDRESS]));
  expect(screen.getByRole("button", { name: /connect wallet/i })).toBeInTheDocument();
});
