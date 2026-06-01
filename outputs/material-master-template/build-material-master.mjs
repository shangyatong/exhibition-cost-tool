import fs from "node:fs/promises";
import path from "node:path";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const outputDir = path.resolve("outputs/material-master-template");
const workbook = Workbook.create();
const sheet = workbook.worksheets.add("物料主数据表");

sheet.getRange("A1:C1").values = [[
  "物料名称",
  "单件重量_kg",
  "国内采购单价",
]];

sheet.getRange("A2:C2").values = [[
  null,
  null,
  null,
]];

const headerRange = sheet.getRange("A1:C1");
headerRange.format.fill.color = "#355C7D";
headerRange.format.font.color = "#FFFFFF";
headerRange.format.font.bold = true;
headerRange.format.horizontalAlignment = "center";
headerRange.format.verticalAlignment = "center";

sheet.getRange("A1:C200").format.verticalAlignment = "center";
sheet.getRange("A1:A200").setNumberFormat("@");
sheet.getRange("B2:B200").setNumberFormat("0.000");
sheet.getRange("C2:C200").setNumberFormat('"¥"#,##0.00');

sheet.getRange("A:A").format.columnWidthPx = 180;
sheet.getRange("B:B").format.columnWidthPx = 130;
sheet.getRange("C:C").format.columnWidthPx = 140;
sheet.getRange("1:1").format.rowHeightPx = 28;
sheet.freezePanes.freezeRows(1);

const table = sheet.tables.add("A1:C2", true, "MaterialMasterData");
table.showBandedRows = true;
table.showFilterButton = true;
table.highlightFirstColumn = true;

const check = await workbook.inspect({
  kind: "table",
  range: "物料主数据表!A1:C3",
  include: "values,formulas",
  tableMaxRows: 3,
  tableMaxCols: 3,
});

console.log("INSPECT_START");
console.log(check.ndjson);
console.log("INSPECT_END");

const render = await workbook.render({
  sheetName: "物料主数据表",
  range: "A1:C8",
  scale: 2,
});

await fs.mkdir(outputDir, { recursive: true });
await fs.writeFile(
  path.join(outputDir, "material-master-preview.png"),
  Buffer.from(await render.arrayBuffer()),
);

const xlsx = await SpreadsheetFile.exportXlsx(workbook);
await xlsx.save(path.join(outputDir, "物料主数据表.xlsx"));

console.log("OUTPUT_XLSX", path.join(outputDir, "物料主数据表.xlsx"));
