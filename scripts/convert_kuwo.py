#!/usr/bin/env python3
"""Convert the Kuwo Surge module into a native Loon plugin.

This intentionally supports the source module's known sections and fails closed
when an upstream format change cannot be converted safely.
"""
from pathlib import Path
import re
import sys

SOURCE = Path("upstream/kuwo.sgmodule")
TARGET = Path("kuwo.plugin")
LOCAL_SCRIPT_URL = "https://raw.githubusercontent.com/ytu543323-rgb/proxy-rules/main/kuwo.js"

def split_sections(text):
    meta = {}
    sections = {}
    current = None
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("#!"):
            key, sep, value = line[2:].partition("=")
            if sep:
                meta[key.strip().lower()] = value.strip()
            continue
        if line.startswith("#"):
            continue
        if line.startswith("[") and line.endswith("]"):
            current = line[1:-1].strip().lower()
            if current in sections:
                raise ValueError(f"重复配置段: {current}")
            sections[current] = []
            continue
        if current is None:
            raise ValueError(f"段落外存在无法识别的内容: {line}")
        sections[current].append(line)
    return meta, sections

def convert_map_local(lines):
    output = []
    for line in lines:
        # Surge Map Local: <URL regex> data-type=... data="..." status-code=... header="..."
        m = re.match(r'^(.*?)\s+data-type=(\S+)(?:\s+data="(.*?)")?(?:\s+status-code=(\d+))?(?:\s+header="(.*?)")?$', line)
        if not m:
            raise ValueError(f"无法转换 Map Local 规则: {line}")
        pattern, data_type, data, status, headers = m.groups()
        # Normalize the malformed escaped slash currently present in the upstream URL.
        pattern = pattern.replace(r"kuwopay\vip-tab", r"kuwopay/vip-tab")
        if data is None:
            raise ValueError(f"Map Local 规则缺少内联 data，暂不自动转换: {line}")
        if data_type not in ("text", "json", "plain", "html", "javascript", "css"):
            raise ValueError(f"不支持的 Map Local data-type: {data_type}")
        # Loon's JSON mock sets the correct JSON content type. Preserve other
        # response headers as explicit legacy response-header actions only if needed.
        loon_type = "json" if data_type == "text" and headers and "Content-Type:application/json" in headers else data_type
        status = status or "200"
        escaped = data.replace("\\", "\\\\").replace('"', '\\"')
        output.append(f'{pattern} mock-response-body data-type={loon_type} data="{escaped}" status-code={status}')
    return output

def convert_script(lines):
    output = []
    for line in lines:
        # Match the source's named http-response script declaration.
        m = re.match(r'^(.*?)\s*=\s*type=http-response,\s*pattern=(.*?),\s*script-path=(.*?),\s*requires-body=(true|false)(?:,\s*max-size=.*?)?(?:,\s*timeout=(\d+))?$', line)
        if not m:
            raise ValueError(f"无法转换 Script 规则: {line}")
        tag, pattern, script, requires_body, timeout = m.groups()
        timeout = timeout or "60"
        # Keep the original script URL in the upstream module as the source of truth.
        # The generated plugin uses the synchronized copy in this repository.
        if not script.startswith("https://raw.githubusercontent.com/Yuheng0101/X/main/Scripts/Kuwo/kuwo.js"):
            raise ValueError(f"上游脚本地址发生变化，需人工确认: {script}")
        output.append(f'http-response {pattern} script-path={LOCAL_SCRIPT_URL}, requires-body={requires_body}, timeout={timeout}, tag={tag.strip()}')
    return output

def main():
    text = SOURCE.read_text(encoding="utf-8")
    meta, sections = split_sections(text)
    allowed = {"map local", "script", "mitm"}
    unknown = set(sections) - allowed
    if unknown:
        raise ValueError("发现尚未适配的配置段: " + ", ".join(sorted(unknown)))
    if "map local" not in sections or "script" not in sections or "mitm" not in sections:
        raise ValueError("源模块缺少预期的 Map Local、Script 或 MITM 段落")

    name = meta.get("name", "酷我音乐").strip()
    desc = meta.get("desc", "酷我音乐功能增强").strip()
    author = meta.get("author", "Unknown").strip()
    lines = [
        f"#!name = {name}",
        f"#!desc = {desc}",
        f"#!author = {author}",
    ]
    for key in ("homepage", "tag", "date"):
        if meta.get(key):
            lines.append(f"#!{key} = {meta[key]}")
    if meta.get("version"):
        lines.append(f"#!version = {meta['version']}")
    lines += ["", "[Rewrite]"]
    lines += convert_map_local(sections["map local"])
    lines += ["", "[Script]"]
    lines += convert_script(sections["script"])

    mitm_lines = sections["mitm"]
    hostnames = []
    for line in mitm_lines:
        m = re.match(r'^hostname\s*=\s*(?:%APPEND%\s*)?(.+)$', line, re.I)
        if not m:
            raise ValueError(f"无法转换 MITM 规则: {line}")
        hostnames.extend(x.strip() for x in m.group(1).split(",") if x.strip())
    if not hostnames:
        raise ValueError("MITM hostname 为空")
    lines += ["", "[Mitm]", "hostname = " + ",".join(dict.fromkeys(hostnames)), ""]
    TARGET.write_text("\n".join(lines), encoding="utf-8")

if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"转换失败，未覆盖现有插件: {exc}", file=sys.stderr)
        sys.exit(1)
