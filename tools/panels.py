"""Generate the CustomHudLayout from the repository root."""
from pathlib import Path


def var(name):
    return "{s:" + name + "}"


def label(name, style="Note"):
    return f'<Label class="{style}" text="{var(name)}"/>'


def button(key, text, style="Btn"):
    return f'<Button class="{style}" id="{key}"><Label text="{text}"/></Button>'


def choice(key, name, style="Btn"):
    return button(key, var(name), style)


def row(*items, style="Row"):
    return f'<Panel class="{style}">' + "".join(items) + '</Panel>'


def panel(key, *items):
    return f'<Panel id="{key}" class="Screen Hidden">\n' + "\n".join(items) + "\n</Panel>"


def controls(i):
    return (f'<Panel id="R{i}" class="Control">' + label(f"n{i}", "Field")
            + button(f"L{i}", "−", "Step") + label(f"v{i}", "Value")
            + button(f"H{i}", "+", "Step") + "</Panel>")


def difference(i):
    return row(row(label(f"key{i}", "Key"), label(f"diff{i}", "Diff"), style="Values"),
               choice(f"Pick{i}", f"pick{i}", "Pick"), style="Comparison")


navigation = row(button("Prev", "‹", "Arrow"), label("counter", "Counter"),
                 button("Next", "›", "Arrow"), choice("Cancel", "cancel", "Right"))
editor = panel("Editor",
    row(button("A", "A", "Profile"), button("B", "B", "Profile"),
        label("slot", "Status"), choice("Copy", "copy", "Copy")),
    row(*(choice(key, f"t{i}", "Tab") for i, key in enumerate(("Cross", "Hands", "Radar")))),
    row(*(choice(f"P{i+1}", f"p{i}", "Preset") for i in range(3))),
    *(controls(i) for i in range(6)),
    row(label("gun", "Gear"), button("AK", "AK-47", "Gun"),
        button("M4", "M4A1-S", "Gun"), button("USP", "USP-S", "Gun")),
    row(label("result", "Result")), row(label("current", "Result")),
    row(choice("Apply", "apply", "Apply"), choice("Restore", "restore", "Restore"),
        choice("Originals", "backup", "Originals")),
    row(choice("Run", "run", "Run"), choice("Test", "free", "Free")),
    row(choice("Keep", "keep", "Right")))
review = panel("Review", label("heading", "Heading"), label("summary", "Summary"),
    label("columns", "Legend"), *(difference(i) for i in range(5)),
    row(choice("Confirm", "confirm", "Confirm"), choice("ReviewKeep", "keep", "Keep"),
        choice("Undo", "undo", "Undo")))
manual = panel("Manual", label("manualTitle", "Heading"),
               *(label(f"raw{i}", "Raw") for i in range(10)))
found = panel("Found", label("found", "Heading"), row(choice("Compare", "compare", "Confirm"),
              choice("FoundKeep", "keep", "Keep"), choice("Later", "later", "Undo")))
keep = panel("KeepPrompt", label("question", "Question"), row(choice("ConfirmKeep", "yes", "Confirm"),
             choice("CancelKeep", "cancel", "Right")))
body = "\n".join([
    '<root><styles><include src="file://{resources}/styles/custom_game/vsem_setup.css"/></styles><Panel class="Root">',
    '<Panel class="Bar Hidden" id="Bar" hittest="false">' + label("line", "BarTop") + label("sub", "BarSub") + '</Panel>',
    '<Panel class="Menu Hidden" id="Menu">',
    row('<Label class="Brand" text="VSEM  /  PRAC"/><Label class="Title" text="SETUP"/>',
        choice("Lang", "lang", "Lang"), button("Close", "×", "Close"), style="Head"),
    editor, review, manual, panel("Details", label("advice"), label("warning"), navigation),
    found, keep, panel("Progress", label("progress", "Heading")),
    label("state", "Summary"), label("notice"), '</Panel></Panel></root>', ""
])
Path("source/panorama/layout/custom_game/vsem_setup.xml").write_text(body, encoding="utf8", newline="\n")
