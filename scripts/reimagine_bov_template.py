from __future__ import annotations

from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation


OUTPUT_PATH = Path("/workspace/BOV_Template_Reimagined.xlsx")


def style_header(cell) -> None:
    cell.font = Font(bold=True, color="FFFFFF")
    cell.fill = PatternFill("solid", fgColor="1F4E78")
    cell.alignment = Alignment(horizontal="center", vertical="center")


def style_section(cell) -> None:
    cell.font = Font(bold=True, color="FFFFFF")
    cell.fill = PatternFill("solid", fgColor="2F75B5")
    cell.alignment = Alignment(horizontal="left", vertical="center")


def apply_grid(ws, start_row: int, end_row: int, start_col: int, end_col: int) -> None:
    border = Border(
        left=Side(style="thin", color="D9D9D9"),
        right=Side(style="thin", color="D9D9D9"),
        top=Side(style="thin", color="D9D9D9"),
        bottom=Side(style="thin", color="D9D9D9"),
    )
    for r in range(start_row, end_row + 1):
        for c in range(start_col, end_col + 1):
            ws.cell(r, c).border = border


def build_inputs_sheet(wb: Workbook) -> None:
    ws = wb.active
    ws.title = "01_Inputs"

    ws["A1"] = "Multifamily BOV Model - Dynamic Inputs"
    ws["A1"].font = Font(bold=True, size=14, color="1F4E78")
    ws.merge_cells("A1:F1")

    ws["A3"] = "Property Information"
    style_section(ws["A3"])
    ws.merge_cells("A3:F3")

    labels = [
        ("A4", "Property Name", "B4", "Sample Apartments"),
        ("A5", "Address", "B5", ""),
        ("A6", "City", "B6", ""),
        ("D6", "State", "E6", ""),
        ("A7", "Submarket", "B7", ""),
        ("D7", "Year Built", "E7", 1985),
        ("A8", "Net Rentable SF", "B8", 18000),
        ("D8", "Parcel Size (SF)", "E8", 25000),
    ]
    for l_cell, l_text, v_cell, v_val in labels:
        ws[l_cell] = l_text
        ws[l_cell].font = Font(bold=True)
        ws[v_cell] = v_val

    ws["A10"] = "Underwriting Assumptions"
    style_section(ws["A10"])
    ws.merge_cells("A10:F10")

    assumptions = [
        ("A11", "Purchase Price", "B11", 4500000),
        ("A12", "Vacancy Rate", "B12", 0.05),
        ("A13", "Other Income (Annual)", "B13", 25000),
        ("A14", "Exit Cap Rate", "B14", 0.055),
        ("A15", "Rent Growth (Annual)", "B15", 0.03),
        ("A16", "Expense Growth (Annual)", "B16", 0.03),
        ("A17", "Hold Period (Years)", "B17", 5),
        ("D11", "LTV", "E11", 0.70),
        ("D12", "Interest Rate", "E12", 0.0675),
        ("D13", "Amortization (Years)", "E13", 30),
        ("D14", "Closing Costs (% of Exit)", "E14", 0.03),
        ("D15", "Scenario", "E15", "Base"),
    ]
    for l_cell, l_text, v_cell, v_val in assumptions:
        ws[l_cell] = l_text
        ws[l_cell].font = Font(bold=True)
        ws[v_cell] = v_val

    scenario_dv = DataValidation(type="list", formula1='"Downside,Base,Upside"', allow_blank=False)
    ws.add_data_validation(scenario_dv)
    scenario_dv.add(ws["E15"])

    ws["D17"] = "Rent Multiplier"
    ws["E17"] = '=IF(E15="Downside",0.95,IF(E15="Upside",1.05,1.0))'
    ws["D18"] = "Exit Cap Adj."
    ws["E18"] = '=IF(E15="Downside",0.005,IF(E15="Upside",-0.0025,0))'
    ws["D17"].font = ws["D18"].font = Font(bold=True)

    percent_cells = ["B12", "B14", "B15", "B16", "E11", "E12", "E14", "E17", "E18"]
    for c in percent_cells:
        ws[c].number_format = "0.00%"
    ws["B11"].number_format = ws["A1"].number_format
    ws["B13"].number_format = "$#,##0"
    ws["B11"].number_format = "$#,##0"

    for col, width in {"A": 30, "B": 18, "C": 4, "D": 24, "E": 16, "F": 4}.items():
        ws.column_dimensions[col].width = width

    apply_grid(ws, 4, 8, 1, 5)
    apply_grid(ws, 11, 18, 1, 5)


def build_unit_mix_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("02_UnitMix")
    ws["A1"] = "Unit Mix and Revenue"
    ws["A1"].font = Font(bold=True, size=13, color="1F4E78")
    headers = ["Unit Type", "Units", "Avg SF", "In-Place Rent", "Market Rent", "Current Monthly", "Market Monthly"]
    for idx, h in enumerate(headers, start=1):
        c = ws.cell(3, idx, h)
        style_header(c)

    for row in range(4, 14):
        ws[f"A{row}"] = ""
        ws[f"B{row}"] = 0
        ws[f"C{row}"] = 0
        ws[f"D{row}"] = 0
        ws[f"E{row}"] = 0
        ws[f"F{row}"] = f"=B{row}*D{row}"
        ws[f"G{row}"] = f"=B{row}*E{row}*'01_Inputs'!E17"

    ws["A15"] = "Totals"
    ws["A15"].font = Font(bold=True)
    ws["B15"] = "=SUM(B4:B13)"
    ws["C15"] = "=SUMPRODUCT(B4:B13,C4:C13)/MAX(1,B15)"
    ws["F15"] = "=SUM(F4:F13)"
    ws["G15"] = "=SUM(G4:G13)"
    for c in ["B15", "C15", "F15", "G15"]:
        ws[c].font = Font(bold=True)

    ws["A17"] = "Annual Current GSI"
    ws["B17"] = "=F15*12"
    ws["A18"] = "Annual Market GSI"
    ws["B18"] = "=G15*12"
    ws["A19"] = "Weighted Avg Rent / SF (Market)"
    ws["B19"] = "=G15/MAX(1,SUMPRODUCT(B4:B13,C4:C13))"

    for r in range(4, 16):
        ws[f"D{r}"].number_format = "$#,##0"
        ws[f"E{r}"].number_format = "$#,##0"
        ws[f"F{r}"].number_format = "$#,##0"
        ws[f"G{r}"].number_format = "$#,##0"
    ws["B17"].number_format = ws["B18"].number_format = "$#,##0"
    ws["B19"].number_format = "$0.00"

    for col, width in {"A": 16, "B": 9, "C": 10, "D": 14, "E": 14, "F": 15, "G": 15}.items():
        ws.column_dimensions[col].width = width
    apply_grid(ws, 3, 15, 1, 7)


def build_opex_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("03_Opex")
    ws["A1"] = "Operating Expense Model"
    ws["A1"].font = Font(bold=True, size=13, color="1F4E78")

    headers = ["Expense Line Item", "Current Annual", "Per Unit", "Stabilized Annual"]
    for i, h in enumerate(headers, start=1):
        cell = ws.cell(3, i, h)
        style_header(cell)

    lines = [
        "Water & Sewer",
        "Trash",
        "Landscaping",
        "Pest Control",
        "Repairs & Maintenance",
        "Management",
        "Taxes",
        "Insurance",
        "Utilities",
        "Reserves",
        "Other",
    ]
    start = 4
    for idx, item in enumerate(lines):
        r = start + idx
        ws[f"A{r}"] = item
        ws[f"B{r}"] = 0
        ws[f"C{r}"] = f"=IF('02_UnitMix'!B15=0,0,B{r}/'02_UnitMix'!B15)"
        ws[f"D{r}"] = f"=B{r}*(1+'01_Inputs'!B16)^'01_Inputs'!B17"

    total_row = start + len(lines)
    ws[f"A{total_row}"] = "Total Opex"
    ws[f"B{total_row}"] = f"=SUM(B{start}:B{total_row-1})"
    ws[f"C{total_row}"] = f"=IF('02_UnitMix'!B15=0,0,B{total_row}/'02_UnitMix'!B15)"
    ws[f"D{total_row}"] = f"=SUM(D{start}:D{total_row-1})"
    for c in ["A", "B", "C", "D"]:
        ws[f"{c}{total_row}"].font = Font(bold=True)

    for r in range(start, total_row + 1):
        ws[f"B{r}"].number_format = "$#,##0"
        ws[f"C{r}"].number_format = "$#,##0"
        ws[f"D{r}"].number_format = "$#,##0"

    for col, w in {"A": 28, "B": 16, "C": 12, "D": 18}.items():
        ws.column_dimensions[col].width = w
    apply_grid(ws, 3, total_row, 1, 4)


def build_capex_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("04_CapEx")
    ws["A1"] = "Capital Expenditure Budget"
    ws["A1"].font = Font(bold=True, size=13, color="1F4E78")
    for idx, h in enumerate(["Category", "Amount", "Per Unit", "Per SF"], start=1):
        cell = ws.cell(3, idx, h)
        style_header(cell)

    categories = ["Interiors", "Exterior", "Roof", "Systems", "Deferred Maint.", "Contingency", "Other"]
    for i, cat in enumerate(categories, start=4):
        ws[f"A{i}"] = cat
        ws[f"B{i}"] = 0
        ws[f"C{i}"] = f"=IF('02_UnitMix'!B15=0,0,B{i}/'02_UnitMix'!B15)"
        ws[f"D{i}"] = f"=IF('01_Inputs'!B8=0,0,B{i}/'01_Inputs'!B8)"

    total = 4 + len(categories)
    ws[f"A{total}"] = "Total CapEx"
    ws[f"B{total}"] = f"=SUM(B4:B{total-1})"
    ws[f"C{total}"] = f"=IF('02_UnitMix'!B15=0,0,B{total}/'02_UnitMix'!B15)"
    ws[f"D{total}"] = f"=IF('01_Inputs'!B8=0,0,B{total}/'01_Inputs'!B8)"
    for c in "ABCD":
        ws[f"{c}{total}"].font = Font(bold=True)
    for r in range(4, total + 1):
        ws[f"B{r}"].number_format = "$#,##0"
        ws[f"C{r}"].number_format = "$#,##0"
        ws[f"D{r}"].number_format = "$#,##0.00"
    for col, w in {"A": 22, "B": 15, "C": 12, "D": 12}.items():
        ws.column_dimensions[col].width = w
    apply_grid(ws, 3, total, 1, 4)


def build_valuation_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("05_Valuation")
    ws["A1"] = "Valuation Summary"
    ws["A1"].font = Font(bold=True, size=13, color="1F4E78")
    ws.merge_cells("A1:E1")

    rows = [
        ("A3", "Revenue and NOI"),
        ("A4", "Current GSI", "B4", "='02_UnitMix'!B17"),
        ("A5", "Market GSI", "B5", "='02_UnitMix'!B18"),
        ("A6", "Vacancy Allowance", "B6", "=B5*'01_Inputs'!B12"),
        ("A7", "Other Income", "B7", "='01_Inputs'!B13"),
        ("A8", "Effective Gross Income", "B8", "=B5-B6+B7"),
        ("A9", "Stabilized Opex", "B9", "='03_Opex'!D15"),
        ("A10", "Stabilized NOI", "B10", "=B8-B9"),
        ("A12", "Value and Cost Basis"),
        ("A13", "Purchase Price", "B13", "='01_Inputs'!B11"),
        ("A14", "CapEx Budget", "B14", "='04_CapEx'!B11"),
        ("A15", "Total Cost Basis", "B15", "=B13+B14"),
        ("A16", "Exit Cap Rate", "B16", "='01_Inputs'!B14+'01_Inputs'!E18"),
        ("A17", "Implied Exit Value", "B17", "=B10/B16"),
        ("A18", "Price / Unit", "B18", "=B13/'02_UnitMix'!B15"),
        ("A19", "Price / SF", "B19", "=B13/'01_Inputs'!B8"),
    ]
    for item in rows:
        if len(item) == 2:
            ws[item[0]] = item[1]
            style_section(ws[item[0]])
            ws.merge_cells(f"{item[0]}:E{item[0][1:]}")
        else:
            ws[item[0]] = item[1]
            ws[item[0]].font = Font(bold=True)
            ws[item[2]] = item[3]

    for c in ["B4", "B5", "B6", "B7", "B8", "B9", "B10", "B13", "B14", "B15", "B17", "B18", "B19"]:
        ws[c].number_format = "$#,##0"
    ws["B16"].number_format = "0.00%"
    ws["B10"].fill = PatternFill("solid", fgColor="E2F0D9")
    ws["B17"].fill = PatternFill("solid", fgColor="FFF2CC")
    apply_grid(ws, 4, 10, 1, 2)
    apply_grid(ws, 13, 19, 1, 2)
    ws.column_dimensions["A"].width = 28
    ws.column_dimensions["B"].width = 18
    ws.column_dimensions["C"].width = 3
    ws.column_dimensions["D"].width = 3
    ws.column_dimensions["E"].width = 3


def build_debt_return_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("06_DebtReturns")
    ws["A1"] = "Debt and Return Metrics"
    ws["A1"].font = Font(bold=True, size=13, color="1F4E78")

    ws["A3"] = "Debt Sizing"
    style_section(ws["A3"])
    ws.merge_cells("A3:D3")
    debt_rows = [
        ("A4", "Purchase Price", "B4", "='01_Inputs'!B11"),
        ("A5", "LTV", "B5", "='01_Inputs'!E11"),
        ("A6", "Loan Amount", "B6", "=B4*B5"),
        ("A7", "Equity", "B7", "=B4-B6"),
        ("A8", "Interest Rate", "B8", "='01_Inputs'!E12"),
        ("A9", "Amortization", "B9", "='01_Inputs'!E13"),
        ("A10", "Annual Debt Service", "B10", "=-PMT(B8/12,B9*12,B6)*12"),
    ]
    for l, lt, v, f in debt_rows:
        ws[l] = lt
        ws[l].font = Font(bold=True)
        ws[v] = f

    ws["A12"] = "Returns"
    style_section(ws["A12"])
    ws.merge_cells("A12:D12")
    ret_rows = [
        ("A13", "NOI", "B13", "='05_Valuation'!B10"),
        ("A14", "Cash Flow Before Tax", "B14", "=B13-B10"),
        ("A15", "Cash-on-Cash", "B15", "=IF(B7=0,0,B14/B7)"),
        ("A16", "Exit Value", "B16", "='05_Valuation'!B17"),
        ("A17", "Exit Costs", "B17", "=B16*'01_Inputs'!E14"),
        ("A18", "Net Sale Proceeds Before Debt", "B18", "=B16-B17"),
        ("A19", "Net Proceeds After Debt", "B19", "=B18-B6"),
        ("A20", "Total Profit", "B20", "=B19+B14-'04_CapEx'!B11"),
        ("A21", "Equity Multiple", "B21", "=IF(B7+'04_CapEx'!B11=0,0,(B19+B14)/(B7+'04_CapEx'!B11))"),
        ("A22", "Levered IRR (simple annualized)", "B22", "=IF(B7+'04_CapEx'!B11=0,0,((B19)/(B7+'04_CapEx'!B11))^(1/'01_Inputs'!B17)-1)"),
        ("A23", "DSCR", "B23", "=IF(B10=0,0,B13/B10)"),
    ]
    for l, lt, v, f in ret_rows:
        ws[l] = lt
        ws[l].font = Font(bold=True)
        ws[v] = f

    for c in ["B4", "B6", "B7", "B10", "B13", "B14", "B16", "B17", "B18", "B19", "B20"]:
        ws[c].number_format = "$#,##0"
    for c in ["B5", "B8", "B15", "B21", "B22"]:
        ws[c].number_format = "0.00%"
    ws["B23"].number_format = "0.00x"
    ws["B9"].number_format = "0"
    ws["B23"].fill = PatternFill("solid", fgColor="E2F0D9")
    ws.conditional_formatting.add("B23", FormulaRule(formula=["B23<1.20"], fill=PatternFill("solid", fgColor="F8CBAD")))

    apply_grid(ws, 4, 10, 1, 2)
    apply_grid(ws, 13, 23, 1, 2)
    ws.column_dimensions["A"].width = 34
    ws.column_dimensions["B"].width = 20
    ws.column_dimensions["C"].width = 4
    ws.column_dimensions["D"].width = 4


def build_comps_sheets(wb: Workbook) -> None:
    rent = wb.create_sheet("07_RentComps")
    rent["A1"] = "Rent Comparable Properties"
    rent["A1"].font = Font(bold=True, size=13, color="1F4E78")
    rent_headers = ["Property", "Address", "Unit Mix", "Avg Unit SF", "Avg Rent", "$/SF", "Year Built", "Notes"]
    for i, h in enumerate(rent_headers, start=1):
        style_header(rent.cell(3, i, h))
    for row in range(4, 16):
        rent[f"F{row}"] = f"=IF(D{row}=0,0,E{row}/D{row})"
    apply_grid(rent, 3, 15, 1, 8)
    for col, w in {"A": 20, "B": 24, "C": 14, "D": 11, "E": 11, "F": 9, "G": 10, "H": 22}.items():
        rent.column_dimensions[col].width = w
    for r in range(4, 16):
        rent[f"E{r}"].number_format = "$#,##0"
        rent[f"F{r}"].number_format = "$0.00"

    sale = wb.create_sheet("08_SaleComps")
    sale["A1"] = "Sale Comparable Properties"
    sale["A1"].font = Font(bold=True, size=13, color="1F4E78")
    sale_headers = ["Property", "Address", "Units", "Sale Price", "Price/Unit", "Cap Rate", "Date", "Notes"]
    for i, h in enumerate(sale_headers, start=1):
        style_header(sale.cell(3, i, h))
    for row in range(4, 16):
        sale[f"E{row}"] = f"=IF(C{row}=0,0,D{row}/C{row})"
    apply_grid(sale, 3, 15, 1, 8)
    for col, w in {"A": 20, "B": 24, "C": 8, "D": 14, "E": 12, "F": 9, "G": 12, "H": 22}.items():
        sale.column_dimensions[col].width = w
    for r in range(4, 16):
        sale[f"D{r}"].number_format = "$#,##0"
        sale[f"E{r}"].number_format = "$#,##0"
        sale[f"F{r}"].number_format = "0.00%"


def build_dashboard_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("09_Dashboard")
    ws["A1"] = "BOV Snapshot Dashboard"
    ws["A1"].font = Font(bold=True, size=15, color="1F4E78")

    kpis = [
        ("A3", "Scenario", "B3", "='01_Inputs'!E15"),
        ("A4", "Units", "B4", "='02_UnitMix'!B15"),
        ("A5", "Purchase Price", "B5", "='01_Inputs'!B11"),
        ("A6", "Stabilized NOI", "B6", "='05_Valuation'!B10"),
        ("A7", "Implied Exit Value", "B7", "='05_Valuation'!B17"),
        ("A8", "Cash-on-Cash", "B8", "='06_DebtReturns'!B15"),
        ("A9", "Equity Multiple", "B9", "='06_DebtReturns'!B21"),
        ("A10", "Levered IRR", "B10", "='06_DebtReturns'!B22"),
        ("A11", "DSCR", "B11", "='06_DebtReturns'!B23"),
    ]
    for l, lt, v, f in kpis:
        ws[l] = lt
        ws[l].font = Font(bold=True)
        ws[v] = f

    for c in ["B5", "B6", "B7"]:
        ws[c].number_format = "$#,##0"
    for c in ["B8", "B9", "B10"]:
        ws[c].number_format = "0.00%"
    ws["B11"].number_format = "0.00x"

    ws["D3"] = "Quick Checks"
    style_section(ws["D3"])
    ws.merge_cells("D3:F3")
    ws["D4"] = "Vacancy <= 7%"
    ws["E4"] = "=IF('01_Inputs'!B12<=0.07,\"PASS\",\"REVIEW\")"
    ws["D5"] = "DSCR >= 1.20x"
    ws["E5"] = "=IF(B11>=1.2,\"PASS\",\"REVIEW\")"
    ws["D6"] = "Exit Cap >= In-Place"
    ws["E6"] = "=IF('05_Valuation'!B16>='01_Inputs'!B14,\"PASS\",\"REVIEW\")"
    ws["D7"] = "CapEx / Unit"
    ws["E7"] = "='04_CapEx'!C11"
    ws["E7"].number_format = "$#,##0"

    for r in range(4, 7):
        ws.conditional_formatting.add(
            f"E{r}",
            FormulaRule(formula=[f'E{r}="PASS"'], fill=PatternFill("solid", fgColor="C6EFCE")),
        )
        ws.conditional_formatting.add(
            f"E{r}",
            FormulaRule(formula=[f'E{r}="REVIEW"'], fill=PatternFill("solid", fgColor="F8CBAD")),
        )

    apply_grid(ws, 3, 11, 1, 2)
    apply_grid(ws, 3, 7, 4, 5)
    ws.column_dimensions["A"].width = 22
    ws.column_dimensions["B"].width = 16
    ws.column_dimensions["C"].width = 6
    ws.column_dimensions["D"].width = 20
    ws.column_dimensions["E"].width = 14
    ws.column_dimensions["F"].width = 5


def freeze_and_filter(wb: Workbook) -> None:
    for ws in wb.worksheets:
        if ws.title.startswith("0") and ws.title != "09_Dashboard":
            ws.freeze_panes = "A4"
        else:
            ws.freeze_panes = "A3"

    # Auto-filter for data entry sheets.
    for title, end_col, end_row in [("02_UnitMix", 7, 15), ("07_RentComps", 8, 15), ("08_SaleComps", 8, 15)]:
        ws = wb[title]
        ws.auto_filter.ref = f"A3:{get_column_letter(end_col)}{end_row}"


def build_workbook() -> None:
    wb = Workbook()
    build_inputs_sheet(wb)
    build_unit_mix_sheet(wb)
    build_opex_sheet(wb)
    build_capex_sheet(wb)
    build_valuation_sheet(wb)
    build_debt_return_sheet(wb)
    build_comps_sheets(wb)
    build_dashboard_sheet(wb)
    freeze_and_filter(wb)
    wb.save(OUTPUT_PATH)


if __name__ == "__main__":
    build_workbook()
