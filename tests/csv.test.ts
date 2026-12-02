import { describe, expect, it } from "vitest";
import { csvToRecords, parseCsv } from "@/data/csv";

describe("parseCsv", () => {
  it("parses simple rows", () => {
    expect(parseCsv("a,b,c\n1,2,3\n")).toEqual([["a", "b", "c"], ["1", "2", "3"]]);
  });

  it("handles a missing final newline and empty fields", () => {
    expect(parseCsv("a,,c\n1,2,")).toEqual([["a", "", "c"], ["1", "2", ""]]);
  });

  it("strips a UTF-8 BOM at the start", () => {
    const rows = parseCsv("﻿id,name\nx,y");
    expect(rows[0]).toEqual(["id", "name"]);
  });

  it("handles quoted fields containing commas", () => {
    expect(parseCsv('id,desc\n1,"warm, sweet, loud"')).toEqual([["id", "desc"], ["1", "warm, sweet, loud"]]);
  });

  it("handles escaped quotes inside quoted fields", () => {
    expect(parseCsv('a\n"He said ""hi"""')).toEqual([["a"], ['He said "hi"']]);
  });

  it("handles line breaks (LF and CRLF) inside quoted fields", () => {
    expect(parseCsv('a,b\n"line1\nline2",x\n"r1\r\nr2",y')).toEqual([
      ["a", "b"],
      ["line1\nline2", "x"],
      ["r1\nr2", "y"],
    ]);
  });

  it("handles CRLF and lone CR row endings", () => {
    expect(parseCsv("a,b\r\n1,2\r3,4\r\n")).toEqual([["a", "b"], ["1", "2"], ["3", "4"]]);
  });

  it("handles BOM + quotes + commas + newlines together", () => {
    const text = '﻿id,description\r\nx,"A, ""quoted""\r\nmulti-line, text"\r\ny,plain\r\n';
    expect(parseCsv(text)).toEqual([["id", "description"], ["x", 'A, "quoted"\nmulti-line, text'], ["y", "plain"]]);
  });

  it("keeps Khmer text intact", () => {
    expect(parseCsv("km\nទឹកអប់ ក្លិនស្រស់")[1]).toEqual(["ទឹកអប់ ក្លិនស្រស់"]);
  });
});

describe("csvToRecords", () => {
  it("maps rows to lower-cased headers, drops blank rows and keeps Sheet row numbers", () => {
    const { headers, records } = csvToRecords(parseCsv(" ID ,Name\n1,A\n,\n2,B"));
    expect(headers).toEqual(["id", "name"]);
    expect(records).toEqual([
      { rowNumber: 2, data: { id: "1", name: "A" } },
      { rowNumber: 4, data: { id: "2", name: "B" } },
    ]);
  });

  it("fills missing trailing cells with empty strings", () => {
    const { records } = csvToRecords(parseCsv("a,b,c\n1"));
    expect(records[0]?.data).toEqual({ a: "1", b: "", c: "" });
  });
});
