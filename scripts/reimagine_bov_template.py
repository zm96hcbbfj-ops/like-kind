from __future__ import annotations

from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

OUTPUT_PATH = Path("/workspace/BOV_Template_Reimagined.xlsx")

BLUE = "1F4E78"
MID_BLUE = "2F75B5"
LIGHT_BLUE = "DDEBF7"
GREEN = "E2F0D9"
YELLOW = "FFF2CC"
RED = "F8CBAD"
GRID = "D9D9D9"


def style_header(cell) -> None:
    cell.font = Font(bold=True, color="FFFFFF")
    cell.fill = PatternFill("solid", fgColor=BLUE)
    cell.alignment = Alignment(horizontal="center", vertical="center")


def style_section(cell) -> None:
    cell.font = Font(bold=True, color="FFFFFF")
    cell.fill = PatternFill("solid", fgColor=MID_BLUE)
    cell.alignment = Alignment(horizontal="left", vertical="center")


def style_subtle(cell) -> None:
    cell.fill = PatternFill("solid", fgColor=LIGHT_BLUE)
    cell.font = Font(bold=True)


def money(cell) -> None:
    cell.number_format = "$#,##0"


def money_one(cell) -> None:
    cell.number_format = "$#,##0.0"


def percent(cell) -> None:
    cell.number_format = "0.00%"


def multiple(cell) -> None:
    cell.number_format = "0.00x"


def integer(cell) -> None:
    cell.number_format = "0"


def apply_grid(ws, start_row: int, end_row: int, start_col: int, end_col: int) -> None:
    border = Border(
        left=Side(style="thin", color=GRID),
        right=Side(style="thin", color=GRID),
        top=Side(style="thin", color=GRID),
        bottom=Side(style="thin", color=GRID),
    )
    for r in range(start_row, end_row + 1):
        for c in range(start_col, end_col + 1):
            ws.cell(r, c).border = border


def build_inputs_sheet(wb: Workbook) -> None:
    ws = wb.active
    ws.title = "01_Inputs"

    ws["A1"] = "Multifamily BOV Model - Dynamic Acquisition Inputs"
    ws["A1"].font = Font(bold=True, size=14, color=BLUE)
    ws.merge_cells("A1:F1")

    ws["A3"] = "Property Information"
    style_section(ws["A3"])
    ws.merge_cells("A3:F3")

    info = [
        ("A4", "Property Name", "B4", "Sample Apartments"),
        ("A5", "Address", "B5", ""),
        ("A6", "City", "B6", ""),
        ("D6", "State", "E6", "CA"),
        ("A7", "Submarket", "B7", ""),
        ("D7", "Year Built", "E7", 1985),
        ("A8", "Net Rentable SF", "B8", 18000),
        ("D8", "Parcel Size (SF)", "E8", 25000),
    ]
    for l_cell, l_text, v_cell, v_val in info:
        ws[l_cell] = l_text
        ws[l_cell].font = Font(bold=True)
        ws[v_cell] = v_val

    ws["A10"] = "Acquisition / Operations Assumptions"
    style_section(ws["A10"])
    ws.merge_cells("A10:F10")

    assumptions = [
        ("A11", "Purchase Price", "B11", 4500000),
        ("A12", "Going-in Vacancy", "B12", 0.05),
        ("A13", "Other Income (Annual)", "B13", 25000),
        ("A14", "Exit Cap Rate", "B14", 0.055),
        ("A15", "Annual Rent Growth", "B15", 0.03),
        ("A16", "Annual Expense Growth", "B16", 0.03),
        ("A17", "Hold Period (Years)", "B17", 5),
        ("A18", "Economic Occupancy at Stabilization", "B18", 0.95),
        ("D11", "LTV", "E11", 0.70),
        ("D12", "Interest Rate", "E12", 0.0675),
        ("D13", "Amortization (Years)", "E13", 30),
        ("D14", "Sale Costs (% of Gross Sale)", "E14", 0.03),
        ("D15", "Scenario", "E15", "Base"),
        ("D16", "Renovation Months", "E16", 12),
        ("D17", "Tax Reassessment on Purchase", "E17", 1.00),
        ("D18", "Mgmt Fee on EGI", "E18", 0.04),
    ]
    for l_cell, l_text, v_cell, v_val in assumptions:
        ws[l_cell] = l_text
        ws[l_cell].font = Font(bold=True)
        ws[v_cell] = v_val

    scenario_dv = DataValidation(type="list", formula1='"Downside,Base,Upside"', allow_blank=False)
    ws.add_data_validation(scenario_dv)
    scenario_dv.add(ws["E15"])

    ws["A20"] = "Scenario Modifiers"
    style_section(ws["A20"])
    ws.merge_cells("A20:F20")
    ws["A21"] = "Rent Multiplier"
    ws["B21"] = '=IF(E15="Downside",0.94,IF(E15="Upside",1.06,1.00))'
    ws["A22"] = "Expense Multiplier"
    ws["B22"] = '=IF(E15="Downside",1.05,IF(E15="Upside",0.98,1.00))'
    ws["D21"] = "Exit Cap Adjustment"
    ws["E21"] = '=IF(E15="Downside",0.0050,IF(E15="Upside",-0.0025,0))'
    ws["D22"] = "Stabilization Delay (Months)"
    ws["E22"] = '=IF(E15="Downside",6,IF(E15="Upside",-3,0))'
    for c in ["A21", "A22", "D21", "D22"]:
        ws[c].font = Font(bold=True)

    for ref in ["B11", "B13", "B8", "E8"]:
        money(ws[ref])
    for ref in ["B12", "B14", "B15", "B16", "B18", "E11", "E12", "E14", "E17", "E18", "B21", "B22", "E21"]:
        percent(ws[ref])
    integer(ws["B17"])
    integer(ws["E13"])
    integer(ws["E16"])
    integer(ws["E22"])

    for col, width in {"A": 34, "B": 18, "C": 4, "D": 28, "E": 18, "F": 4}.items():
        ws.column_dimensions[col].width = width

    ws["A24"] = "One-Page Investment Snapshot"
    style_section(ws["A24"])
    ws.merge_cells("A24:F24")

    snapshot_rows = [
        ("A25", "Units", "B25", "='02_UnitMix'!B15"),
        ("A26", "Purchase Price", "B26", "='01_Inputs'!B11"),
        ("A27", "Total Basis (w/ CapEx)", "B27", "='05_Valuation'!B16"),
        ("A28", "Stabilized NOI", "B28", "='05_Valuation'!B11"),
        ("A29", "Exit Value", "B29", "='05_Valuation'!B18"),
        ("A30", "Cash-on-Cash", "B30", "='06_DebtReturns'!B18"),
        ("A31", "Equity Multiple", "B31", "='06_DebtReturns'!B24"),
        ("A32", "Levered IRR", "B32", "='06_DebtReturns'!B25"),
        ("A33", "DSCR", "B33", "='06_DebtReturns'!B26"),
        ("A34", "Debt Yield", "B34", "='06_DebtReturns'!B27"),
    ]
    for l_cell, l_txt, v_cell, v_formula in snapshot_rows:
        ws[l_cell] = l_txt
        ws[l_cell].font = Font(bold=True)
        ws[v_cell] = v_formula

    money_cells = ["B26", "B27", "B28", "B29"]
    for c in money_cells:
        money(ws[c])
    for c in ["B30", "B32", "B34"]:
        percent(ws[c])
    for c in ["B31", "B33"]:
        multiple(ws[c])
    integer(ws["B25"])

    ws["D25"] = "Comp / Market Context"
    style_subtle(ws["D25"])
    ws.merge_cells("D25:E25")
    ws["D26"] = "Avg Rent Comp $/SF"
    ws["E26"] = "='07_RentComps'!B17"
    ws["D27"] = "Avg Sale Comp $/Unit"
    ws["E27"] = "='08_SaleComps'!B17"
    ws["D28"] = "Subject Basis / Unit"
    ws["E28"] = "='05_Valuation'!B21"
    ws["D29"] = "Sensitivity (Base Cell)"
    ws["E29"] = "='11_Sensitivity'!D6"
    for c in ["D26", "D27", "D28", "D29"]:
        ws[c].font = Font(bold=True)
    money_one(ws["E26"])
    money(ws["E27"])
    money(ws["E28"])
    multiple(ws["E29"])

    ws["D31"] = "Quick Checks"
    style_subtle(ws["D31"])
    ws.merge_cells("D31:E31")
    ws["D32"] = "DSCR >= 1.20x"
    ws["E32"] = "=IF(B33>=1.2,\"PASS\",\"REVIEW\")"
    ws["D33"] = "CoC >= 6%"
    ws["E33"] = "=IF(B30>=0.06,\"PASS\",\"REVIEW\")"
    ws["D34"] = "Basis/Unit <= Comp"
    ws["E34"] = "=IF(E28<=E27,\"PASS\",\"REVIEW\")"
    for c in ["D32", "D33", "D34"]:
        ws[c].font = Font(bold=True)
    for r in [32, 33, 34]:
        ws.conditional_formatting.add(
            f"E{r}",
            FormulaRule(formula=[f'E{r}="PASS"'], fill=PatternFill("solid", fgColor="C6EFCE")),
        )
        ws.conditional_formatting.add(
            f"E{r}",
            FormulaRule(formula=[f'E{r}="REVIEW"'], fill=PatternFill("solid", fgColor=RED)),
        )

    apply_grid(ws, 4, 8, 1, 5)
    apply_grid(ws, 11, 18, 1, 5)
    apply_grid(ws, 21, 22, 1, 5)
    apply_grid(ws, 25, 34, 1, 2)
    apply_grid(ws, 26, 29, 4, 5)
    apply_grid(ws, 32, 34, 4, 5)


def build_unit_mix_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("02_UnitMix")
    ws["A1"] = "Unit Mix and Revenue"
    ws["A1"].font = Font(bold=True, size=13, color=BLUE)
    headers = ["Unit Type", "Units", "Avg SF", "In-Place Rent", "Renovated Rent", "Loss to Lease", "Current Monthly", "Stabilized Monthly"]
    for idx, h in enumerate(headers, start=1):
        style_header(ws.cell(3, idx, h))

    for row in range(4, 14):
        ws[f"A{row}"] = ""
        ws[f"B{row}"] = 0
        ws[f"C{row}"] = 0
        ws[f"D{row}"] = 0
        ws[f"E{row}"] = 0
        ws[f"F{row}"] = f"=IF(E{row}=0,0,1-D{row}/E{row})"
        ws[f"G{row}"] = f"=B{row}*D{row}"
        ws[f"H{row}"] = f"=B{row}*E{row}*'01_Inputs'!B21*'01_Inputs'!B18"

    ws["A15"] = "Totals"
    ws["A15"].font = Font(bold=True)
    ws["B15"] = "=SUM(B4:B13)"
    ws["C15"] = "=SUMPRODUCT(B4:B13,C4:C13)/MAX(1,B15)"
    ws["G15"] = "=SUM(G4:G13)"
    ws["H15"] = "=SUM(H4:H13)"
    for c in ["B15", "C15", "G15", "H15"]:
        ws[c].font = Font(bold=True)

    ws["A17"] = "Annual Current GSI"
    ws["B17"] = "=G15*12"
    ws["A18"] = "Annual Stabilized GSI"
    ws["B18"] = "=H15*12"
    ws["A19"] = "Weighted Avg Renovated Rent / SF"
    ws["B19"] = "=IF(SUMPRODUCT(B4:B13,C4:C13)=0,0,H15/SUMPRODUCT(B4:B13,C4:C13))"
    ws["A20"] = "Blended Loss to Lease"
    ws["B20"] = "=IF(H15=0,0,1-G15/H15)"

    for r in range(4, 16):
        for ref in [f"D{r}", f"E{r}", f"G{r}", f"H{r}"]:
            money(ws[ref])
        percent(ws[f"F{r}"])
    for ref in ["B17", "B18"]:
        money(ws[ref])
    money_one(ws["B19"])
    percent(ws["B20"])

    for col, width in {"A": 16, "B": 9, "C": 10, "D": 14, "E": 16, "F": 12, "G": 15, "H": 16}.items():
        ws.column_dimensions[col].width = width
    apply_grid(ws, 3, 15, 1, 8)


def build_opex_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("03_Opex")
    ws["A1"] = "Operating Expense Model"
    ws["A1"].font = Font(bold=True, size=13, color=BLUE)

    headers = ["Expense Line Item", "Current Annual", "Per Unit", "Per SF", "Stabilized Annual"]
    for i, h in enumerate(headers, start=1):
        style_header(ws.cell(3, i, h))

    lines = [
        "Payroll / Onsite",
        "Water & Sewer",
        "Trash",
        "Landscaping",
        "Pest Control",
        "Repairs & Maintenance",
        "Contract Services",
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
        ws[f"D{r}"] = f"=IF('01_Inputs'!B8=0,0,B{r}/'01_Inputs'!B8)"
        if item == "Taxes":
            ws[f"E{r}"] = "='01_Inputs'!B11*'01_Inputs'!E17"
        elif item == "Reserves":
            ws[f"E{r}"] = "='02_UnitMix'!B15*250"
        elif item == "Insurance":
            ws[f"E{r}"] = f"=B{r}*(1+'01_Inputs'!B16)^'01_Inputs'!B17*'01_Inputs'!B22"
        else:
            ws[f"E{r}"] = f"=B{r}*(1+'01_Inputs'!B16)^'01_Inputs'!B17*'01_Inputs'!B22"

    total_row = start + len(lines)
    ws[f"A{total_row}"] = "Total Opex"
    ws[f"B{total_row}"] = f"=SUM(B{start}:B{total_row-1})"
    ws[f"C{total_row}"] = f"=IF('02_UnitMix'!B15=0,0,B{total_row}/'02_UnitMix'!B15)"
    ws[f"D{total_row}"] = f"=IF('01_Inputs'!B8=0,0,B{total_row}/'01_Inputs'!B8)"
    ws[f"E{total_row}"] = f"=SUM(E{start}:E{total_row-1})"
    for c in ["A", "B", "C", "D", "E"]:
        ws[f"{c}{total_row}"].font = Font(bold=True)

    mgmt_row = start + lines.index("Contract Services") + 1
    ws[f"A{total_row + 2}"] = "Separate management fee assumption"
    ws[f"B{total_row + 2}"] = "='05_Valuation'!B9*'01_Inputs'!E18"
    ws[f"A{total_row + 2}"].font = Font(italic=True)
    money(ws[f"B{total_row + 2}"])

    for r in range(start, total_row + 1):
        for c in ["B", "C", "D", "E"]:
            money(ws[f"{c}{r}"])

    for col, w in {"A": 28, "B": 16, "C": 12, "D": 12, "E": 18}.items():
        ws.column_dimensions[col].width = w
    apply_grid(ws, 3, total_row, 1, 5)


def build_capex_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("04_CapEx")
    ws["A1"] = "Capital Expenditure Budget and Timing"
    ws["A1"].font = Font(bold=True, size=13, color=BLUE)
    for idx, h in enumerate(["Category", "Amount", "Month 0", "Year 1", "Year 2+", "Per Unit", "Per SF"], start=1):
        style_header(ws.cell(3, idx, h))

    categories = ["Interiors", "Exterior", "Roof", "Systems", "Amenity / Common Area", "Deferred Maintenance", "Contingency", "Other"]
    for i, cat in enumerate(categories, start=4):
        ws[f"A{i}"] = cat
        ws[f"B{i}"] = 0
        ws[f"C{i}"] = 0.30
        ws[f"D{i}"] = 0.60
        ws[f"E{i}"] = f"=1-C{i}-D{i}"
        ws[f"F{i}"] = f"=IF('02_UnitMix'!B15=0,0,B{i}/'02_UnitMix'!B15)"
        ws[f"G{i}"] = f"=IF('01_Inputs'!B8=0,0,B{i}/'01_Inputs'!B8)"
        percent(ws[f"C{i}"])
        percent(ws[f"D{i}"])
        percent(ws[f"E{i}"])

    total = 4 + len(categories)
    ws[f"A{total}"] = "Total CapEx"
    ws[f"B{total}"] = f"=SUM(B4:B{total-1})"
    ws[f"C{total}"] = f"=SUMPRODUCT(B4:B{total-1},C4:C{total-1})/MAX(1,B{total})"
    ws[f"D{total}"] = f"=SUMPRODUCT(B4:B{total-1},D4:D{total-1})/MAX(1,B{total})"
    ws[f"E{total}"] = f"=SUMPRODUCT(B4:B{total-1},E4:E{total-1})/MAX(1,B{total})"
    ws[f"F{total}"] = f"=IF('02_UnitMix'!B15=0,0,B{total}/'02_UnitMix'!B15)"
    ws[f"G{total}"] = f"=IF('01_Inputs'!B8=0,0,B{total}/'01_Inputs'!B8)"
    for c in "ABCDEFG":
        ws[f"{c}{total}"].font = Font(bold=True)
    for r in range(4, total + 1):
        money(ws[f"B{r}"])
        money(ws[f"F{r}"])
        money_one(ws[f"G{r}"])
    for col, w in {"A": 24, "B": 15, "C": 10, "D": 10, "E": 10, "F": 12, "G": 12}.items():
        ws.column_dimensions[col].width = w
    apply_grid(ws, 3, total, 1, 7)


def build_valuation_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("05_Valuation")
    ws["A1"] = "Valuation Summary"
    ws["A1"].font = Font(bold=True, size=13, color=BLUE)
    ws.merge_cells("A1:E1")

    rows = [
        ("A3", "Income Bridge"),
        ("A4", "Current Gross Scheduled Income", "B4", "='02_UnitMix'!B17"),
        ("A5", "Stabilized Gross Scheduled Income", "B5", "='02_UnitMix'!B18"),
        ("A6", "Loss to Lease", "B6", "='02_UnitMix'!B20"),
        ("A7", "Vacancy Allowance", "B7", "=B5*(1-'01_Inputs'!B18)"),
        ("A8", "Other Income", "B8", "='01_Inputs'!B13"),
        ("A9", "Effective Gross Income", "B9", "=B5-B7+B8"),
        ("A10", "Operating Expenses", "B10", "='03_Opex'!E16+'03_Opex'!B18"),
        ("A11", "Stabilized NOI", "B11", "=B9-B10"),
        ("A13", "Value and Cost Basis"),
        ("A14", "Purchase Price", "B14", "='01_Inputs'!B11"),
        ("A15", "CapEx Budget", "B15", "='04_CapEx'!B12"),
        ("A16", "Total Cost Basis", "B16", "=B14+B15"),
        ("A17", "Exit Cap Rate", "B17", "='01_Inputs'!B14+'01_Inputs'!E21"),
        ("A18", "Implied Exit Value", "B18", "=B11/B17"),
        ("A19", "Price / Unit", "B19", "=B14/'02_UnitMix'!B15"),
        ("A20", "Price / SF", "B20", "=B14/'01_Inputs'!B8"),
        ("A21", "Basis / Unit incl. CapEx", "B21", "=B16/'02_UnitMix'!B15"),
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

    for c in ["B4", "B5", "B7", "B8", "B9", "B10", "B11", "B14", "B15", "B16", "B18", "B19", "B20", "B21"]:
        money(ws[c])
    for c in ["B6", "B17"]:
        percent(ws[c])
    ws["B11"].fill = PatternFill("solid", fgColor=GREEN)
    ws["B18"].fill = PatternFill("solid", fgColor=YELLOW)
    apply_grid(ws, 4, 11, 1, 2)
    apply_grid(ws, 14, 21, 1, 2)
    ws.column_dimensions["A"].width = 30
    ws.column_dimensions["B"].width = 18
    for col in ["C", "D", "E"]:
        ws.column_dimensions[col].width = 3


def build_debt_return_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("06_DebtReturns")
    ws["A1"] = "Debt and Return Metrics"
    ws["A1"].font = Font(bold=True, size=13, color=BLUE)

    ws["A3"] = "Debt Sizing"
    style_section(ws["A3"])
    ws.merge_cells("A3:D3")
    debt_rows = [
        ("A4", "Purchase Price", "B4", "='01_Inputs'!B11"),
        ("A5", "LTV", "B5", "='01_Inputs'!E11"),
        ("A6", "Loan Amount", "B6", "=B4*B5"),
        ("A7", "Equity for Purchase", "B7", "=B4-B6"),
        ("A8", "CapEx", "B8", "='04_CapEx'!B12"),
        ("A9", "Total Equity Required", "B9", "=B7+B8"),
        ("A10", "Interest Rate", "B10", "='01_Inputs'!E12"),
        ("A11", "Amortization", "B11", "='01_Inputs'!E13"),
        ("A12", "Annual Debt Service", "B12", "=-PMT(B10/12,B11*12,B6)*12"),
        ("A13", "Yr-1 Principal Paydown", "B13", "=-CUMPRINC(B10/12,B11*12,B6,1,12,0)"),
    ]
    for l, lt, v, f in debt_rows:
        ws[l] = lt
        ws[l].font = Font(bold=True)
        ws[v] = f

    ws["A15"] = "Returns"
    style_section(ws["A15"])
    ws.merge_cells("A15:D15")
    ret_rows = [
        ("A16", "Stabilized NOI", "B16", "='05_Valuation'!B11"),
        ("A17", "Cash Flow Before Tax", "B17", "='10_Projections'!M12"),
        ("A18", "Cash-on-Cash", "B18", "=IF(B9=0,0,B17/B9)"),
        ("A19", "Exit Value", "B19", "='10_Projections'!M16"),
        ("A20", "Sale Costs", "B20", "=B19*'01_Inputs'!E14"),
        ("A21", "Remaining Loan Balance", "B21", "='10_Projections'!M17"),
        ("A22", "Net Sale Proceeds", "B22", "='10_Projections'!M18"),
        ("A23", "Net Cash to Equity", "B23", "=B22+B17"),
        ("A24", "Equity Multiple", "B24", "=IF(B9=0,0,'10_Projections'!M19)"),
        ("A25", "Levered IRR", "B25", "='10_Projections'!M20"),
        ("A26", "DSCR", "B26", "=IF(B12=0,0,B16/B12)"),
        ("A27", "Debt Yield", "B27", "=IF(B6=0,0,B16/B6)"),
    ]
    for l, lt, v, f in ret_rows:
        ws[l] = lt
        ws[l].font = Font(bold=True)
        ws[v] = f

    for c in ["B4", "B6", "B7", "B8", "B9", "B12", "B13", "B16", "B17", "B19", "B20", "B21", "B22", "B23"]:
        money(ws[c])
    for c in ["B5", "B10", "B18", "B25", "B27"]:
        percent(ws[c])
    for c in ["B24", "B26"]:
        multiple(ws[c])
    integer(ws["B11"])
    ws["B26"].fill = PatternFill("solid", fgColor=GREEN)
    ws.conditional_formatting.add("B26", FormulaRule(formula=["B26<1.20"], fill=PatternFill("solid", fgColor=RED)))

    apply_grid(ws, 4, 13, 1, 2)
    apply_grid(ws, 16, 27, 1, 2)
    ws.column_dimensions["A"].width = 34
    ws.column_dimensions["B"].width = 20


def build_comps_sheets(wb: Workbook) -> None:
    rent = wb.create_sheet("07_RentComps")
    rent["A1"] = "Rent Comparable Properties"
    rent["A1"].font = Font(bold=True, size=13, color=BLUE)
    headers = ["Property", "Address", "Unit Mix", "Avg Unit SF", "Avg Rent", "$/SF", "Year Built", "Distance", "Notes"]
    for i, h in enumerate(headers, start=1):
        style_header(rent.cell(3, i, h))
    for row in range(4, 16):
        rent[f"F{row}"] = f"=IF(D{row}=0,0,E{row}/D{row})"
    rent["A17"] = "Average Comp Rent / SF"
    rent["B17"] = "=AVERAGEIF(F4:F15,\">0\")"
    money_one(rent["B17"])
    apply_grid(rent, 3, 15, 1, 9)
    for col, w in {"A": 20, "B": 24, "C": 14, "D": 11, "E": 11, "F": 9, "G": 10, "H": 10, "I": 22}.items():
        rent.column_dimensions[col].width = w
    for r in range(4, 16):
        money(rent[f"E{r}"])
        money_one(rent[f"F{r}"])

    sale = wb.create_sheet("08_SaleComps")
    sale["A1"] = "Sale Comparable Properties"
    sale["A1"].font = Font(bold=True, size=13, color=BLUE)
    headers = ["Property", "Address", "Units", "Sale Price", "Price/Unit", "Cap Rate", "Date", "Distance", "Notes"]
    for i, h in enumerate(headers, start=1):
        style_header(sale.cell(3, i, h))
    for row in range(4, 16):
        sale[f"E{row}"] = f"=IF(C{row}=0,0,D{row}/C{row})"
    sale["A17"] = "Average Comp Price / Unit"
    sale["B17"] = "=AVERAGEIF(E4:E15,\">0\")"
    money(sale["B17"])
    apply_grid(sale, 3, 15, 1, 9)
    for col, w in {"A": 20, "B": 24, "C": 8, "D": 14, "E": 12, "F": 9, "G": 12, "H": 10, "I": 22}.items():
        sale.column_dimensions[col].width = w
    for r in range(4, 16):
        money(sale[f"D{r}"])
        money(sale[f"E{r}"])
        percent(sale[f"F{r}"])


def build_dashboard_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("09_Dashboard")
    ws["A1"] = "BOV Snapshot Dashboard"
    ws["A1"].font = Font(bold=True, size=15, color=BLUE)

    kpis = [
        ("A3", "Scenario", "B3", "='01_Inputs'!E15"),
        ("A4", "Units", "B4", "='02_UnitMix'!B15"),
        ("A5", "Purchase Price", "B5", "='01_Inputs'!B11"),
        ("A6", "Total Basis", "B6", "='05_Valuation'!B16"),
        ("A7", "Stabilized NOI", "B7", "='05_Valuation'!B11"),
        ("A8", "Exit Value", "B8", "='05_Valuation'!B18"),
        ("A9", "Cash-on-Cash", "B9", "='06_DebtReturns'!B18"),
        ("A10", "Equity Multiple", "B10", "='06_DebtReturns'!B24"),
        ("A11", "Levered IRR", "B11", "='06_DebtReturns'!B25"),
        ("A12", "DSCR", "B12", "='06_DebtReturns'!B26"),
    ]
    for l, lt, v, f in kpis:
        ws[l] = lt
        ws[l].font = Font(bold=True)
        ws[v] = f

    for c in ["B5", "B6", "B7", "B8"]:
        money(ws[c])
    for c in ["B9", "B11"]:
        percent(ws[c])
    for c in ["B10", "B12"]:
        multiple(ws[c])

    ws["D3"] = "Quick Checks"
    style_section(ws["D3"])
    ws.merge_cells("D3:F3")
    checks = [
        (4, "DSCR >= 1.20x", "=IF(B12>=1.2,\"PASS\",\"REVIEW\")"),
        (5, "Cash-on-Cash >= 6%", "=IF(B9>=0.06,\"PASS\",\"REVIEW\")"),
        (6, "Loss to Lease <= 10%", "=IF('02_UnitMix'!B20<=0.10,\"PASS\",\"REVIEW\")"),
        (7, "Basis / Unit vs Comp", "=IF('05_Valuation'!B21<='08_SaleComps'!B17,\"PASS\",\"REVIEW\")"),
    ]
    for row, label, formula in checks:
        ws[f"D{row}"] = label
        ws[f"E{row}"] = formula
        ws.conditional_formatting.add(
            f"E{row}",
            FormulaRule(formula=[f'E{row}="PASS"'], fill=PatternFill("solid", fgColor="C6EFCE")),
        )
        ws.conditional_formatting.add(
            f"E{row}",
            FormulaRule(formula=[f'E{row}="REVIEW"'], fill=PatternFill("solid", fgColor=RED)),
        )

    ws["D9"] = "Comp Context"
    style_section(ws["D9"])
    ws.merge_cells("D9:F9")
    ws["D10"] = "Avg Rent Comp $/SF"
    ws["E10"] = "='07_RentComps'!B17"
    ws["D11"] = "Avg Sale Comp $/Unit"
    ws["E11"] = "='08_SaleComps'!B17"
    ws["D12"] = "Subject Basis / Unit"
    ws["E12"] = "='05_Valuation'!B21"
    money_one(ws["E10"])
    money(ws["E11"])
    money(ws["E12"])

    apply_grid(ws, 3, 12, 1, 2)
    apply_grid(ws, 3, 7, 4, 5)
    apply_grid(ws, 9, 12, 4, 5)
    for col, width in {"A": 22, "B": 16, "C": 4, "D": 22, "E": 16, "F": 4}.items():
        ws.column_dimensions[col].width = width


def build_projection_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("10_Projections")
    ws["A1"] = "5-Year Annual Projection"
    ws["A1"].font = Font(bold=True, size=13, color=BLUE)

    headers = [
        "Metric", "Year 1", "Year 2", "Year 3", "Year 4", "Year 5",
        "Year 6", "Year 7", "Year 8", "Year 9", "Year 10", "Exit", "Selected Hold"
    ]
    for i, h in enumerate(headers, start=1):
        style_header(ws.cell(3, i, h))

    for col in range(2, 12):
        ws.cell(4, col, value=col - 1)
        integer(ws.cell(4, col))
    ws["L4"] = "Terminal"
    ws["M4"] = "At Hold"
    style_subtle(ws["L4"])
    style_subtle(ws["M4"])

    metrics = [
        "Gross Scheduled Income",
        "Vacancy",
        "Other Income",
        "Effective Gross Income",
        "Operating Expenses",
        "NOI",
        "Debt Service",
        "Cash Flow Before Tax",
        "CapEx",
        "Net Cash Flow",
        "Exit Cap Rate",
        "Gross Sale Price",
        "Loan Balance",
        "Net Sale Proceeds",
        "Equity Multiple",
        "Levered IRR",
    ]
    start = 5
    for idx, metric in enumerate(metrics):
        ws.cell(start + idx, 1, metric).font = Font(bold=True)

    # Annual projection columns B:K (Years 1-10)
    for col in range(2, 12):
        letter = get_column_letter(col)
        year_num = col - 1
        prev = get_column_letter(col - 1) if col > 2 else None

        if col == 2:
            ws[f"{letter}5"] = "='02_UnitMix'!B18"
            ws[f"{letter}6"] = f"={letter}5*(1-'01_Inputs'!B18)"
            ws[f"{letter}7"] = "='01_Inputs'!B13"
            ws[f"{letter}8"] = f"={letter}5-{letter}6+{letter}7"
            ws[f"{letter}9"] = "='05_Valuation'!B10"
            ws[f"{letter}10"] = f"={letter}8-{letter}9"
            ws[f"{letter}11"] = "='06_DebtReturns'!B12"
            ws[f"{letter}12"] = f"={letter}10-{letter}11"
        else:
            ws[f"{letter}5"] = f"={prev}5*(1+'01_Inputs'!B15*'01_Inputs'!B21)"
            ws[f"{letter}6"] = f"={letter}5*(1-'01_Inputs'!B18)"
            ws[f"{letter}7"] = f"={prev}7*(1+'01_Inputs'!B15)"
            ws[f"{letter}8"] = f"={letter}5-{letter}6+{letter}7"
            ws[f"{letter}9"] = f"={prev}9*(1+'01_Inputs'!B16*'01_Inputs'!B22)"
            ws[f"{letter}10"] = f"={letter}8-{letter}9"
            ws[f"{letter}11"] = "='06_DebtReturns'!B12"
            ws[f"{letter}12"] = f"={letter}10-{letter}11"

        if year_num == 1:
            ws[f"{letter}13"] = "='04_CapEx'!B12*'04_CapEx'!D12"
        elif year_num == 2:
            ws[f"{letter}13"] = "='04_CapEx'!B12*'04_CapEx'!E12"
        else:
            ws[f"{letter}13"] = "='04_CapEx'!B12*'04_CapEx'!F12/8"
        ws[f"{letter}14"] = f"={letter}12-{letter}13"
        ws[f"{letter}15"] = f"='01_Inputs'!B14+'01_Inputs'!E21"
        ws[f"{letter}16"] = f"={letter}10/{letter}15"
        ws[f"{letter}17"] = f"=MAX(0,'06_DebtReturns'!B6*(1+('01_Inputs'!E12/12))^(12*{year_num})-(-PMT('01_Inputs'!E12/12,'01_Inputs'!E13*12,'06_DebtReturns'!B6))*(((1+('01_Inputs'!E12/12))^(12*{year_num})-1)/('01_Inputs'!E12/12)))"
        ws[f"{letter}18"] = f"={letter}16-({letter}16*'01_Inputs'!E14)-{letter}17"

    # Selected hold values in column M using INDEX
    hold_ref = "'01_Inputs'!B17"
    for row in range(5, 19):
        ws[f"M{row}"] = f"=INDEX(B{row}:K{row},1,{hold_ref})"
    ws["M19"] = "=(M18+SUM(B14:INDEX(K14,1,'01_Inputs'!B17)))/'06_DebtReturns'!B9"
    ws["M20"] = "=((M18+SUM(B14:INDEX(K14,1,'01_Inputs'!B17)))/'06_DebtReturns'!B9)^(1/'01_Inputs'!B17)-1"

    # Exit/selected hold labels
    ws["L15"] = "='01_Inputs'!B14+'01_Inputs'!E21"
    ws["L16"] = "=M10/M15"
    ws["L17"] = "=M17"
    ws["L18"] = "=L16-(L16*'01_Inputs'!E14)-L17"
    ws["L19"] = "=(L18+SUM(B14:INDEX(K14,1,'01_Inputs'!B17)))/'06_DebtReturns'!B9"
    ws["L20"] = "=((L18+SUM(B14:INDEX(K14,1,'01_Inputs'!B17)))/'06_DebtReturns'!B9)^(1/'01_Inputs'!B17)-1"

    # Formatting
    for row in range(5, 19):
        for col in range(2, 14):
            if row == 15:
                percent(ws.cell(row, col))
            else:
                money(ws.cell(row, col))
    multiple(ws["L19"])
    multiple(ws["M19"])
    percent(ws["L20"])
    percent(ws["M20"])

    apply_grid(ws, 3, 20, 1, 13)
    ws.column_dimensions["A"].width = 24
    for col in range(2, 14):
        ws.column_dimensions[get_column_letter(col)].width = 12


def build_sensitivity_sheet(wb: Workbook) -> None:
    ws = wb.create_sheet("11_Sensitivity")
    ws["A1"] = "Exit Cap / Rent Sensitivity"
    ws["A1"].font = Font(bold=True, size=13, color=BLUE)

    ws["A3"] = "Rent Adj."
    style_header(ws["A3"])
    cap_headers = [0.045, 0.05, 0.055, 0.06, 0.065]
    for i, val in enumerate(cap_headers, start=2):
        ws.cell(3, i, value=val)
        style_header(ws.cell(3, i))
        percent(ws.cell(3, i))

    rent_adjs = [0.90, 0.95, 1.00, 1.05, 1.10]
    for r_idx, rent_adj in enumerate(rent_adjs, start=4):
        ws.cell(r_idx, 1, value=rent_adj)
        percent(ws.cell(r_idx, 1))
        for c_idx, cap in enumerate(cap_headers, start=2):
            formula = (
                f"=((('05_Valuation'!B11*{rent_adj})/{get_column_letter(c_idx)}$3)*(1-'01_Inputs'!E14)-'10_Projections'!M17"
                f"+SUM('10_Projections'!B14:INDEX('10_Projections'!K14,1,'01_Inputs'!B17)))/'06_DebtReturns'!B9"
            )
            ws.cell(r_idx, c_idx, value=f"={formula}")
            multiple(ws.cell(r_idx, c_idx))

    ws["A11"] = "Use this grid to test where your equity multiple lands if rents or exit cap move."
    ws["A11"].font = Font(italic=True)
    apply_grid(ws, 3, 8, 1, 6)
    for col, width in {"A": 12, "B": 12, "C": 12, "D": 12, "E": 12, "F": 12}.items():
        ws.column_dimensions[col].width = width


def freeze_and_filter(wb: Workbook) -> None:
    for ws in wb.worksheets:
        if ws.title == "09_Dashboard":
            ws.freeze_panes = "A3"
        elif ws.title in {"10_Projections", "11_Sensitivity"}:
            ws.freeze_panes = "B5"
        else:
            ws.freeze_panes = "A4"

    for title, end_col, end_row in [("02_UnitMix", 8, 15), ("07_RentComps", 9, 15), ("08_SaleComps", 9, 15)]:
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
    build_projection_sheet(wb)
    build_sensitivity_sheet(wb)
    freeze_and_filter(wb)
    wb.save(OUTPUT_PATH)


if __name__ == "__main__":
    build_workbook()
