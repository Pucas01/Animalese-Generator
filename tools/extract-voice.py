import re
import sys
from pathlib import Path

township = Path(sys.argv[1])
out = Path(sys.argv[2])
source = (township / "src/static/jaudio_NES/game/game64.c_inc").read_text()

FUNCTIONS = [
    "Sou_VoiceStart",
    "Sou_VoiceMake",
    "Sou_SpecialRoutine10",
    "Sou_TanboinHenkan",
    "Sou_ChouboinHenkan",
    "Sou_ConnectCheck",
    "Sou_BoinShiinCheck",
    "Na_VoiceSe",
    "Na_MessageStatus",
    "Na_SetVoiceMode",
    "Na_SpecChange",
]


def block_end(start):
    depth = 0
    for match in re.compile(r"//[^\n]*|/\*.*?\*/|[{}]", re.S).finditer(source, start):
        if match[0] == "{":
            depth += 1
        elif match[0] == "}":
            depth -= 1
            if depth == 0:
                return match.end()
    raise SystemExit(f"unbalanced block at offset {start}")


def function(name):
    match = re.search(rf"^[A-Za-z][^\n;=]*\b{name}\([^\n;]*\{{", source, re.M)
    if not match:
        raise SystemExit(f"{name} not found")
    return source[match.start() : block_end(match.start())]


functions = [function(name) for name in FUNCTIONS]
used = set(re.findall(r"\b\w+\b", "\n".join(functions)))

includes = re.findall(r'^#include "[^"]+"', source, re.M)
defines = re.findall(r"^#define (?:\w+_GROUP) [^\n]+", source, re.M)
data = []
for match in re.finditer(
    r"^(?:const )?\w+\*? (\w+)(?:\[[^\]\n]*\])*(?: = [^;{\n]+)?;", source, re.M
):
    if match[1] in used:
        data.append((match.start(), match[0]))
for match in re.finditer(
    r"^(?:const )?\w+\*? (\w+)(?:\[[^\]\n]*\])* = \{", source, re.M
):
    if match[1] in used or match[1] == "sou_voice_se_init":
        data.append(
            (match.start(), source[match.start() : block_end(match.start())] + ";")
        )
data = [text for _, text in sorted(data)]
used |= set(re.findall(r"\b\w+\b", "\n".join(data)))
types = [
    m[0]
    for m in re.finditer(r"^typedef struct (\w+) \{.*?^\} \1;", source, re.M | re.S)
    if m[1] in used
]

prototypes = [
    body[: body.index("{")].replace("extern ", "").strip() + ";" for body in functions
]

out.write_text(
    "\n".join(includes + defines + types + data + prototypes + functions) + "\n"
)
