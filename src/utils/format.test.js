import { chainName, formatBytes, shortenAddress } from "./format";
import { validateFile } from "../services/storage";

test("formatBytes", () => {
  expect(formatBytes(0)).toBe("0 B");
  expect(formatBytes(512)).toBe("512 B");
  expect(formatBytes(1536)).toBe("1.50 KB");
  expect(formatBytes(50 * 1024 * 1024)).toBe("50.0 MB");
  expect(formatBytes(-1)).toBe("—");
});

test("shortenAddress and chainName", () => {
  expect(shortenAddress("0x1234567890abcdef1234567890abcdef12345678")).toBe("0x1234…5678");
  expect(chainName(1)).toBe("Ethereum");
  expect(chainName(999)).toBe("Chain 999");
});

test("validateFile rejects empty and oversized files", () => {
  expect(validateFile({ name: "a", size: 0 })).toMatch(/empty/);
  expect(validateFile({ name: "a", size: 11 }, 10)).toMatch(/larger/);
  expect(validateFile({ name: "a", size: 5 }, 10)).toBeNull();
});
