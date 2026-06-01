import fs from "node:fs/promises";
import path from "node:path";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const outputDir = path.resolve("outputs/country-logistics-template");
const workbook = Workbook.create();
const sheet = workbook.worksheets.add("国家与物流基准表");

const headers = [[
  "国家",
  "当地印刷单价",
  "空运费率_每kg",
  "空运时效_天",
  "海运费率_每kg",
  "海运起步收费重量_kg",
  "海运时效_天",
  "关税预估率",
]];

const starterRow = [[
  null,
  null,
  null,
  null,
  null,
  100,
  null,
  null,
]];

sheet.getRange("A1:H1").values = headers;
sheet.getRange("A2:H2").values = starterRow;

const headerRange = sheet.getRange("A1:H1");
headerRange.format.fill.color = "#1F4E78";
headerRange.format.font.color = "#FFFFFF";
headerRange.format.font.bold = true;
headerRange.format.horizontalAlignment = "center";
headerRange.format.verticalAlignment = "center";

sheet.getRange("A1:H2").format.verticalAlignment = "center";
sheet.getRange("A1:A200").setNumberFormat("@");
sheet.getRange("B2:C200").setNumberFormat('$#,##0.00');
sheet.getRange("D2:D200").setNumberFormat("0");
sheet.getRange("E2:E200").setNumberFormat('$#,##0.00');
sheet.getRange("F2:G200").setNumberFormat("0");
sheet.getRange("H2:H200").setNumberFormat("0.00%");

sheet.getRange("A:A").format.columnWidthPx = 120;
sheet.getRange("B:C").format.columnWidthPx = 130;
sheet.getRange("D:D").format.columnWidthPx = 100;
sheet.getRange("E:E").format.columnWidthPx = 130;
sheet.getRange("F:F").format.columnWidthPx = 170;
sheet.getRange("G:G").format.columnWidthPx = 100;
sheet.getRange("H:H").format.columnWidthPx = 110;

sheet.getRange("1:1").format.rowHeightPx = 28;
sheet.freezePanes.freezeRows(1);

const table = sheet.tables.add("A1:H2", true, "CountryLogisticsBenchmark");
table.showBandedRows = true;
table.showFilterButton = true;
table.highlightFirstColumn = true;

const check = await workbook.inspect({
  kind: "table",
  range: "国家与物流基准表!A1:H3",
  include: "values,formulas",
  tableMaxRows: 3,
  tableMaxCols: 8,
});

console.log("INSPECT_START");
console.log(check.ndjson);
console.log("INSPECT_END");

const render = await workbook.render({
  sheetName: "国家与物流基准表",
  range: "A1:H8",
  scale: 2,
});

await fs.mkdir(outputDir, { recursive: true });
await fs.writeFile(
  path.join(outputDir, "country-logistics-preview.png"),
  Buffer.from(await render.arrayBuffer()),
);

const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(path.join(outputDir, "国家与物流基准表.xlsx"));

console.log("OUTPUT_XLSX", path.join(outputDir, "国家与物流基准表.xlsx"));
