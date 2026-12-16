import { describe,expect,it } from "vitest";
import { alarmFor,projectInput,readFilters,rupiah,safeNext,todayWib } from "../lib/domain";
import fixtures from "./fixtures/acceptance-fixtures.json";
import { protectCell } from "../lib/export";
import { inspectFile } from "../lib/file-format";

describe("AJM domain contracts",()=>{
  it("accepts grouped rupiah for PO without silently changing decimals",()=>{
    const amount = projectInput.shape.poValue;
    expect(amount.parse("Rp 13.385.000")).toBe("13385000");
    expect(amount.parse("9000000000000000")).toBe("9000000000000000");
    for(const value of ["1.50","1,50","0","-100","9.000.000.000.000.001"])
      expect(amount.safeParse(value).success).toBe(false);
  });
  it("shows PO from all years by default and honors explicit year filters",()=>{
    expect(readFilters({}).year).toBeNull();
    expect(readFilters({year:"all"}).year).toBeNull();
    expect(readFilters({year:"2025"}).year).toBe(2025);
    expect(readFilters({year:"2026"}).year).toBe(2026);
  });
  it("uses WIB and follows all alarm fixtures",()=>{
    expect(todayWib(new Date("2026-12-07T17:00:00Z"))).toBe("2026-12-08");
    for(const fixture of fixtures.alarmCases){
      expect(alarmFor({status:fixture.status as "berjalan"|"bap",po_date:fixture.poDate,deadline_date:fixture.deadlineDate,bap_date:fixture.bapDate},fixtures.todayWib)).toBe(fixture.expected);
    }
  });
  it("keeps exact rupiah even past the JS safe integer for aggregates",()=>{
    expect(rupiah("18000000000000001")).toBe("Rp 18.000.000.000.000.001");
  });
  it("normalizes filters and rejects external auth redirects",()=>{
    expect(readFilters({year:"all",alarm:"critical",page:"-2",size:"100",q:"  plant  "}))
      .toMatchObject({year:null,alarm:"CRITICAL",page:1,size:100,q:"plant"});
    expect(safeNext("//example.invalid")).toBe("/");
    expect(safeNext("/w/ajm/projects?year=all")).toBe("/w/ajm/projects?year=all");
  });
  it("sanitizes formula cells and validates binary file signatures",()=>{
    for(const fixture of fixtures.exportCases)expect(protectCell(fixture.input)).toBe(fixture.expectedText);
    expect(protectCell("  @data")).toBe("'  @data");
    expect(inspectFile("work.pdf","application/pdf",new TextEncoder().encode("%PDF-1.7"))?.extension).toBe("pdf");
    expect(inspectFile("work.pdf","application/pdf",new TextEncoder().encode("<html>"))).toBeNull();
  });
});
