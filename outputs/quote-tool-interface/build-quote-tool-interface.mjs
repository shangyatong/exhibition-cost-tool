import fs from "node:fs/promises";
import path from "node:path";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const outputDir = path.resolve("outputs/quote-tool-interface");
const workbook = Workbook.create();

const countrySheet = workbook.worksheets.add("国家与物流基准表");
const materialSheet = workbook.worksheets.add("物料主数据表");
const demandSheet = workbook.worksheets.add("需求与计算表");
const countryRefSheet = workbook.worksheets.add("CountryRef");
const materialRefSheet = workbook.worksheets.add("MaterialRef");

countrySheet.getRange("A1:H1").values = [[
  "国家",
  "当地印刷单价",
  "空运费率_每kg",
  "空运时效_天",
  "海运费率_每kg",
  "海运起步收费重量_kg",
  "海运时效_天",
  "关税预估率",
]];
countrySheet.getRange("A2:H2").values = [[null, null, null, null, null, 100, null, null]];
countrySheet.getRange("A1:H1").format.fill.color = "#1F4E78";
countrySheet.getRange("A1:H1").format.font.color = "#FFFFFF";
countrySheet.getRange("A1:H1").format.font.bold = true;
countrySheet.getRange("A1:H1").format.horizontalAlignment = "center";
countrySheet.getRange("A1:H1").format.verticalAlignment = "center";
countrySheet.getRange("A1:H200").format.verticalAlignment = "center";
countrySheet.getRange("A1:A200").setNumberFormat("@");
countrySheet.getRange("B2:C200").setNumberFormat('$#,##0.00');
countrySheet.getRange("D2:D200").setNumberFormat("0");
countrySheet.getRange("E2:E200").setNumberFormat('$#,##0.00');
countrySheet.getRange("F2:G200").setNumberFormat("0");
countrySheet.getRange("H2:H200").setNumberFormat("0.00%");
countrySheet.getRange("A:A").format.columnWidthPx = 120;
countrySheet.getRange("B:C").format.columnWidthPx = 130;
countrySheet.getRange("D:D").format.columnWidthPx = 100;
countrySheet.getRange("E:E").format.columnWidthPx = 130;
countrySheet.getRange("F:F").format.columnWidthPx = 170;
countrySheet.getRange("G:G").format.columnWidthPx = 100;
countrySheet.getRange("H:H").format.columnWidthPx = 110;
countrySheet.getRange("1:1").format.rowHeightPx = 28;
countrySheet.freezePanes.freezeRows(1);
const countryTable = countrySheet.tables.add("A1:H2", true, "CountryLogisticsBenchmark");
countryTable.showBandedRows = true;
countryTable.showFilterButton = true;
countryTable.highlightFirstColumn = true;

countryRefSheet.getRange("A1:H2").values = [
  ["国家", "当地印刷单价", "空运费率_每kg", "空运时效_天", "海运费率_每kg", "海运起步收费重量_kg", "海运时效_天", "关税预估率"],
  [null, null, null, null, null, 100, null, null],
];

materialSheet.getRange("A1:C1").values = [[
  "物料名称",
  "单件重量_kg",
  "国内采购单价",
]];
materialSheet.getRange("A2:C2").values = [[null, null, null]];
materialSheet.getRange("A1:C1").format.fill.color = "#355C7D";
materialSheet.getRange("A1:C1").format.font.color = "#FFFFFF";
materialSheet.getRange("A1:C1").format.font.bold = true;
materialSheet.getRange("A1:C1").format.horizontalAlignment = "center";
materialSheet.getRange("A1:C1").format.verticalAlignment = "center";
materialSheet.getRange("A1:C200").format.verticalAlignment = "center";
materialSheet.getRange("A1:A200").setNumberFormat("@");
materialSheet.getRange("B2:B200").setNumberFormat("0.000");
materialSheet.getRange("C2:C200").setNumberFormat('"¥"#,##0.00');
materialSheet.getRange("A:A").format.columnWidthPx = 180;
materialSheet.getRange("B:B").format.columnWidthPx = 130;
materialSheet.getRange("C:C").format.columnWidthPx = 140;
materialSheet.getRange("1:1").format.rowHeightPx = 28;
materialSheet.freezePanes.freezeRows(1);
const materialTable = materialSheet.tables.add("A1:C2", true, "MaterialMasterData");
materialTable.showBandedRows = true;
materialTable.showFilterButton = true;
materialTable.highlightFirstColumn = true;

materialRefSheet.getRange("A1:C2").values = [
  ["物料名称", "单件重量_kg", "国内采购单价"],
  [null, null, null],
];

demandSheet.showGridLines = false;
demandSheet.getRange("B2:F2").merge();
demandSheet.getRange("B2").values = [["需求与计算表"]];
demandSheet.getRange("B2:F2").format.fill.color = "#0B3954";
demandSheet.getRange("B2:F2").format.font.color = "#FFFFFF";
demandSheet.getRange("B2:F2").format.font.bold = true;
demandSheet.getRange("B2:F2").format.font.size = 16;
demandSheet.getRange("B2:F2").format.horizontalAlignment = "center";
demandSheet.getRange("B2:F2").format.verticalAlignment = "center";
demandSheet.getRange("2:2").format.rowHeightPx = 34;

demandSheet.getRange("B4:C7").values = [
  ["目标国家", null],
  ["需求物料", null],
  ["需求数量", null],
  ["要求到达日期", null],
];

demandSheet.getRange("B4:B7").format.fill.color = "#DCEAF7";
demandSheet.getRange("B4:B7").format.font.bold = true;
demandSheet.getRange("B4:B7").format.verticalAlignment = "center";
demandSheet.getRange("C4:C7").format.fill.color = "#FFF4CC";
demandSheet.getRange("C4:C7").format.verticalAlignment = "center";
demandSheet.getRange("C4:C7").format.wrapText = false;

demandSheet.getRange("B:B").format.columnWidthPx = 130;
demandSheet.getRange("C:C").format.columnWidthPx = 180;
demandSheet.getRange("D:F").format.columnWidthPx = 95;
demandSheet.getRange("4:7").format.rowHeightPx = 26;
const formRange = demandSheet.getRange("B4:C7");
formRange.format.borders.getItem("EdgeTop").style = "Continuous";
formRange.format.borders.getItem("EdgeBottom").style = "Continuous";
formRange.format.borders.getItem("EdgeLeft").style = "Continuous";
formRange.format.borders.getItem("EdgeRight").style = "Continuous";
formRange.format.borders.getItem("InsideHorizontal").style = "Continuous";
formRange.format.borders.getItem("InsideVertical").style = "Continuous";

demandSheet.getRange("C4").dataValidation = {
  list: {
    inCellDropDown: true,
    source: "=CountryRef!$A$2:$A$200",
  },
};
demandSheet.getRange("C5").dataValidation = {
  list: {
    inCellDropDown: true,
    source: "=MaterialRef!$A$2:$A$200",
  },
};
demandSheet.getRange("C6").dataValidation = {
  rule: { type: "whole", operator: "greaterThan", formula1: 0 },
  errorAlert: {
    style: "stop",
    title: "数量无效",
    message: "请输入大于 0 的需求数量。",
  },
};
demandSheet.getRange("C7").dataValidation = {
  rule: { type: "date", operator: "greaterThan", formula1: "=TODAY()-1" },
  errorAlert: {
    style: "stop",
    title: "日期无效",
    message: "请输入今天或之后的要求到达日期。",
  },
};

demandSheet.getRange("C6").setNumberFormat("0");
demandSheet.getRange("C7").setNumberFormat("yyyy-mm-dd");
demandSheet.freezePanes.freezeRows(3);

demandSheet.getRange("B9:F9").merge();
demandSheet.getRange("B9").values = [["自动计算结果"]];
demandSheet.getRange("B9:F9").format.fill.color = "#1D6F42";
demandSheet.getRange("B9:F9").format.font.color = "#FFFFFF";
demandSheet.getRange("B9:F9").format.font.bold = true;
demandSheet.getRange("B9:F9").format.font.size = 14;
demandSheet.getRange("B9:F9").format.horizontalAlignment = "center";
demandSheet.getRange("B9:F9").format.verticalAlignment = "center";
demandSheet.getRange("9:9").format.rowHeightPx = 30;

demandSheet.getRange("B11:C15").values = [
  ["总重量_kg", null],
  ["国内总印费", null],
  ["方案A_空运成本", null],
  ["方案B_海运成本", null],
  ["方案C_当地印成本", null],
];

demandSheet.getRange("B11:B15").format.fill.color = "#E2F0D9";
demandSheet.getRange("B11:B15").format.font.bold = true;
demandSheet.getRange("B11:C15").format.verticalAlignment = "center";
demandSheet.getRange("C11:C15").format.fill.color = "#F8FBF4";
demandSheet.getRange("11:15").format.rowHeightPx = 26;

const resultRange = demandSheet.getRange("B11:C15");
resultRange.format.borders.getItem("EdgeTop").style = "Continuous";
resultRange.format.borders.getItem("EdgeBottom").style = "Continuous";
resultRange.format.borders.getItem("EdgeLeft").style = "Continuous";
resultRange.format.borders.getItem("EdgeRight").style = "Continuous";
resultRange.format.borders.getItem("InsideHorizontal").style = "Continuous";
resultRange.format.borders.getItem("InsideVertical").style = "Continuous";

demandSheet.getRange("C11:C15").formulas = [[
  '=IF(OR($C$5="",$C$6=""),"", $C$6 * VLOOKUP($C$5,MaterialRef!$A$2:$C$200,2,FALSE))',
], [
  '=IF(OR($C$5="",$C$6=""),"", $C$6 * VLOOKUP($C$5,MaterialRef!$A$2:$C$200,3,FALSE))',
], [
  '=IF(OR($C$4="",$C$5="",$C$6=""),"", C12 + (C11 * VLOOKUP($C$4,CountryRef!$A$2:$H$200,3,FALSE)) + (C12 * VLOOKUP($C$4,CountryRef!$A$2:$H$200,8,FALSE)))',
], [
  '=IF(OR($C$4="",$C$5="",$C$6=""),"", C12 + IF(C11 < VLOOKUP($C$4,CountryRef!$A$2:$H$200,6,FALSE), VLOOKUP($C$4,CountryRef!$A$2:$H$200,6,FALSE) * VLOOKUP($C$4,CountryRef!$A$2:$H$200,5,FALSE), C11 * VLOOKUP($C$4,CountryRef!$A$2:$H$200,5,FALSE)) + (C12 * VLOOKUP($C$4,CountryRef!$A$2:$H$200,8,FALSE)))',
], [
  '=IF(OR($C$4="",$C$6=""),"", $C$6 * VLOOKUP($C$4,CountryRef!$A$2:$H$200,2,FALSE))',
]];

demandSheet.getRange("C11").setNumberFormat("0.000");
demandSheet.getRange("C12:C15").setNumberFormat('"¥"#,##0.00');

demandSheet.getRange("B17:F17").merge();
demandSheet.getRange("B17").values = [["风险排查与系统建议"]];
demandSheet.getRange("B17:F17").format.fill.color = "#7A1F1F";
demandSheet.getRange("B17:F17").format.font.color = "#FFFFFF";
demandSheet.getRange("B17:F17").format.font.bold = true;
demandSheet.getRange("B17:F17").format.font.size = 14;
demandSheet.getRange("B17:F17").format.horizontalAlignment = "center";
demandSheet.getRange("B17:F17").format.verticalAlignment = "center";
demandSheet.getRange("17:17").format.rowHeightPx = 30;

demandSheet.getRange("B19:C21").values = [
  ["海运时效排查", null],
  ["海运重量排查", null],
  ["最终系统建议", null],
];

demandSheet.getRange("B19:B21").format.fill.color = "#F4D9D9";
demandSheet.getRange("B19:B21").format.font.bold = true;
demandSheet.getRange("B19:C21").format.verticalAlignment = "center";
demandSheet.getRange("C19:C21").format.fill.color = "#FCF5F5";
demandSheet.getRange("C19:C21").format.wrapText = true;
demandSheet.getRange("19:21").format.rowHeightPx = 36;

const riskRange = demandSheet.getRange("B19:C21");
riskRange.format.borders.getItem("EdgeTop").style = "Continuous";
riskRange.format.borders.getItem("EdgeBottom").style = "Continuous";
riskRange.format.borders.getItem("EdgeLeft").style = "Continuous";
riskRange.format.borders.getItem("EdgeRight").style = "Continuous";
riskRange.format.borders.getItem("InsideHorizontal").style = "Continuous";
riskRange.format.borders.getItem("InsideVertical").style = "Continuous";

demandSheet.getRange("C19:C21").formulas = [[
  '=IF(OR($C$4="",$C$7=""),"",IF($C$7-TODAY()<VLOOKUP($C$4,CountryRef!$A$2:$H$200,7,FALSE)+7,"【风险】时效不足，海运极可能延误","时效安全"))',
], [
  '=IF(C11="","",IF(C11<100,"【高风险】散货海运低于100kg易丢件","重量达标"))',
], [
  '=IF(OR(C13="",C14="",C15=""),"",IF(OR(ISNUMBER(SEARCH("风险",C19)),ISNUMBER(SEARCH("风险",C20))),IF(C13<=C15,"推荐：方案A_空运成本（因时效/重量风险，已自动排除海运）","推荐：方案C_当地印成本（因时效/重量风险，已自动排除海运）"),IF(AND(C13<=C14,C13<=C15),"推荐：方案A_空运成本，总成本最低",IF(AND(C14<=C13,C14<=C15),"推荐：方案B_海运成本，总成本最低","推荐：方案C_当地印成本，总成本最低"))))',
]];

demandSheet.getRange("C19:C21").format.font.size = 11;

const check = await workbook.inspect({
  kind: "table",
  range: "需求与计算表!B2:C21",
  include: "values,formulas",
  tableMaxRows: 21,
  tableMaxCols: 2,
});

console.log("INSPECT_START");
console.log(check.ndjson);
console.log("INSPECT_END");

const render = await workbook.render({
  sheetName: "需求与计算表",
  range: "A1:F22",
  scale: 2,
});

await fs.mkdir(outputDir, { recursive: true });
await fs.writeFile(
  path.join(outputDir, "quote-tool-interface-preview.png"),
  Buffer.from(await render.arrayBuffer()),
);

const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(path.join(outputDir, "需求与计算表_主界面.xlsx"));

console.log("OUTPUT_XLSX", path.join(outputDir, "需求与计算表_主界面.xlsx"));
