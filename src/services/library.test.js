import { loadFiles, mergeFiles, parseImport, saveFiles, exportFiles } from "./library";

const rec = (cid, uploadedAt = "2026-01-01T00:00:00.000Z") => ({ cid, name: `${cid}.txt`, size: 10, uploadedAt });

afterEach(() => localStorage.clear());

test("save/load round-trips per address, case-insensitively", () => {
  saveFiles("0xABC", [rec("a")]);
  expect(loadFiles("0xabc")).toHaveLength(1);
  expect(loadFiles("0xdef")).toEqual([]);
});

test("loadFiles survives corrupt storage", () => {
  localStorage.setItem("dstore:files:0xabc", "{not json");
  expect(loadFiles("0xabc")).toEqual([]);
  localStorage.setItem("dstore:files:0xabc", JSON.stringify([{ bad: true }, rec("ok")]));
  expect(loadFiles("0xabc").map((f) => f.cid)).toEqual(["ok"]);
});

test("mergeFiles de-duplicates by CID and sorts newest first", () => {
  const merged = mergeFiles([rec("a", "2026-01-01T00:00:00Z")], [rec("a"), rec("b", "2026-02-01T00:00:00Z")]);
  expect(merged.map((f) => f.cid)).toEqual(["b", "a"]);
});

test("parseImport accepts exports and bare arrays, rejects garbage", () => {
  const exported = exportFiles("0xabc", [rec("a")]);
  expect(parseImport(exported)).toHaveLength(1);
  expect(parseImport(JSON.stringify([rec("b")]))).toHaveLength(1);
  expect(() => parseImport('{"foo":1}')).toThrow();
  expect(() => parseImport(JSON.stringify([{ nope: 1 }]))).toThrow();
});
