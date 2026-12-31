#!/usr/bin/env python3
"""Generate compact, token-efficient INDEX.md, symbol maps, and JSDoc headers
for GTAC/MafiaC resource git repositories.
"""

import argparse
import os
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

SKIP_DIRS = {
	".git",
	"node_modules",
	"third-party",
	"typings",
	"tools",
	"sql",
}

DATA_FILENAMES = {
	"files.js",
	"objects.js",
	"gamedata.js",
	"scripts.js",
}


def strip_xml_comments(text):
	return re.sub(r"<!--.*?-->", "", text, flags=re.DOTALL)


def parse_meta_xml(meta_path):
	info = {
		"title": "",
		"description": "",
		"author": "",
		"version": "",
		"priority": "",
		"dependencies": [],
		"scripts": [],
		"exports": [],
	}
	try:
		raw = meta_path.read_text(encoding="utf-8", errors="replace")
		raw = strip_xml_comments(raw)
		root = ET.fromstring(raw)
	except Exception:
		return info

	info_el = root.find("info")
	if info_el is not None:
		info["title"] = info_el.attrib.get("title", "") or info_el.attrib.get("name", "")
		info["description"] = info_el.attrib.get("description", "")
		info["author"] = info_el.attrib.get("author", "")
		info["version"] = info_el.attrib.get("version", "")

	prio_el = root.find("download_priority_group")
	if prio_el is not None and prio_el.text:
		info["priority"] = prio_el.text.strip()

	for dep in root.findall("dependency"):
		src = dep.attrib.get("src", "").strip()
		if src:
			info["dependencies"].append(src)

	for sc in root.findall("script"):
		src = sc.attrib.get("src", "").strip()
		stype = sc.attrib.get("type", "server").strip()
		if src:
			info["scripts"].append((src, stype))

	for ex in root.findall("export"):
		fn = ex.attrib.get("function", "").strip()
		ftype = ex.attrib.get("type", "").strip()
		if fn:
			info["exports"].append((fn, ftype))

	return info


def is_data_or_vendor(rel_path, lines):
	parts = Path(rel_path).parts
	for p in parts[:-1]:
		if p in ("third-party", "typings", "node_modules", "vendor", "lib"):
			return True
	fname = parts[-1]
	if fname.endswith(".min.js"):
		return True
	if fname in DATA_FILENAMES:
		return True
	return False


def scan_js_structure(text):
	"""Scan JS text with comment/string awareness to compute line-level brace depth
	and extract classes, methods, functions, globals, events, and commands.
	"""
	lines = text.splitlines()
	n = len(lines)
	if n == 0:
		return {
			"lines": 0,
			"classes": [],
			"functions": [],
			"globals": [],
			"events": [],
			"net_events": [],
			"commands": [],
			"exports": [],
		}

	# Track brace depth at the start of every line, plus matching closing line for '{'
	line_depth_start = [0] * (n + 1)
	depth = 0
	brace_stack = []  # stack of (open_line_1based, depth_before_open)
	line_closes = {}  # line_1based -> list of (open_line, depth_before)
	open_to_close = {}  # open_line_1based (first '{' of depth d) -> close_line

	in_block_comment = False
	in_string = None  # "'", '"', "`"
	i = 0
	length = len(text)
	line_no = 1
	line_depth_start[1] = 0
	prev_nonspace = ""

	# Simpler line-by-line state machine that tracks open braces per line
	# and maps each open line's first '{' at depth D to its closing line.
	open_stack = []  # list of (line_no, depth_after_open)

	for idx, line in enumerate(lines, start=1):
		line_depth_start[idx] = depth
		j = 0
		llen = len(line)
		while j < llen:
			ch = line[j]
			nxt = line[j + 1] if j + 1 < llen else ""
			if in_block_comment:
				if ch == "*" and nxt == "/":
					in_block_comment = False
					j += 2
					continue
				j += 1
				continue
			if in_string is not None:
				if ch == "\\":
					j += 2
					continue
				if ch == in_string:
					in_string = None
				j += 1
				continue
			if ch == "/" and nxt == "/":
				break
			if ch == "/" and nxt == "*":
				in_block_comment = True
				j += 2
				continue
			if ch in ("'", '"', "`"):
				in_string = ch
				j += 1
				continue
			if ch == "{":
				depth += 1
				open_stack.append((idx, depth))
			elif ch == "}":
				if open_stack:
					ol, od = open_stack.pop()
					if ol not in open_to_close:
						open_to_close[ol] = idx
				depth = max(0, depth - 1)
			j += 1

	# Regexes for declarations
	re_class = re.compile(r"^\s*class\s+([A-Za-z_$][A-Za-z0-9_$]*)(?:\s+extends\s+([A-Za-z_$][A-Za-z0-9_$.]*))?\s*\{")
	re_func = re.compile(r"^\s*(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\((.*)\)\s*\{")
	re_method = re.compile(
		r"^\s*(static\s+)?(?:(get|set)\s+)?(?:async\s+)?([A-Za-z_$][A-Za-z0-9_$]*)\s*\((.*)\)\s*\{"
	)
	re_global = re.compile(r"^(?:let|const|var)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=")
	re_event = re.compile(r"""addEventHandler\s*\(\s*["'`]([^"'`]+)["'`]""")
	re_net = re.compile(r"""addNetworkHandler\s*\(\s*["'`]([^"'`]+)["'`]""")
	re_cmd = re.compile(r"""addCommandHandler\s*\(\s*["'`]([^"'`]+)["'`]""")
	re_export = re.compile(r"""exportFunction\s*\(\s*["'`]([^"'`]+)["'`]""")

	KEYWORDS = {"if", "for", "while", "switch", "catch", "function", "return", "else", "try", "do"}

	classes = []
	functions = []
	globals_list = []
	events = []
	net_events = []
	commands = []
	exports = []

	active_class = None
	active_class_end = 0

	for idx, line in enumerate(lines, start=1):
		d = line_depth_start[idx]

		# Close active class if we passed its end line
		if active_class is not None and idx > active_class_end:
			active_class = None
			active_class_end = 0

		# Check events / network / commands / exports anywhere
		for m in re_event.finditer(line):
			events.append((idx, m.group(1)))
		for m in re_net.finditer(line):
			net_events.append((idx, m.group(1)))
		for m in re_cmd.finditer(line):
			commands.append((idx, m.group(1)))
		for m in re_export.finditer(line):
			exports.append((idx, m.group(1)))

		if d == 0:
			mc = re_class.match(line)
			if mc:
				cname = mc.group(1)
				base = mc.group(2) or ""
				end = open_to_close.get(idx, idx)
				cobj = {
					"name": cname,
					"extends": base,
					"start": idx,
					"end": end,
					"methods": [],
				}
				classes.append(cobj)
				active_class = cobj
				active_class_end = end
				continue

			mf = re_func.match(line)
			if mf:
				fname = mf.group(1)
				params = re.sub(r"\s+", " ", mf.group(2).strip())
				if len(params) > 48:
					params = params[:45] + "..."
				end = open_to_close.get(idx, idx)
				functions.append({
					"name": fname,
					"params": params,
					"start": idx,
					"end": end,
				})
				continue

			mg = re_global.match(line)
			if mg and len(classes) == 0 and len(functions) == 0:
				globals_list.append((idx, mg.group(1)))
		elif active_class is not None and d == 1:
			mm = re_method.match(line)
			if mm:
				is_static = bool(mm.group(1))
				accessor = mm.group(2) or ""
				mname = mm.group(3)
				if mname in KEYWORDS:
					continue
				params = re.sub(r"\s+", " ", mm.group(4).strip())
				if len(params) > 40:
					params = params[:37] + "..."
				end = open_to_close.get(idx, idx)
				active_class["methods"].append({
					"static": is_static,
					"accessor": accessor,
					"name": mname,
					"params": params,
					"start": idx,
					"end": end,
				})

	return {
		"lines": n,
		"classes": classes,
		"functions": functions,
		"globals": globals_list,
		"events": events,
		"net_events": net_events,
		"commands": commands,
		"exports": exports,
	}


def extract_existing_desc(text):
	"""Pull a short 1-line description from a leading comment block if one exists."""
	lines = text.splitlines()[:12]
	for line in lines:
		s = line.strip()
		if not s or s in ("/**", "*/", "/*", "*/", "//", '"use strict";', "'use strict';"):
			continue
		if s.startswith("/*"):
			s = s[2:].strip()
		elif s.startswith("*"):
			s = s[1:].strip()
		elif s.startswith("//"):
			s = s[2:].strip()
		else:
			break
		if s.startswith("@") or s.startswith("===") or s.startswith("---"):
			continue
		if s.startswith("Script:"):
			continue
		if len(s) > 10:
			if len(s) > 90:
				s = s[:87] + "..."
			return s
	return ""


def make_header(rel_path, side, scan, symbol_map_rel=None, summary=None):
	parts = [f"/**"]
	fname = Path(rel_path).name
	if summary:
		parts.append(f" * @file {fname} — {summary}")
	else:
		parts.append(f" * @file {fname}")
	parts.append(f" * @side {side}")
	if scan["classes"]:
		cnames = ", ".join(c["name"] for c in scan["classes"][:6])
		parts.append(f" * @classes {cnames}")
	if symbol_map_rel:
		parts.append(f" * @see {symbol_map_rel} for symbol and line-range map")
	parts.append(" */")
	return "\n".join(parts) + "\n\n"


def has_file_header(text):
	head = "\n".join(text.splitlines()[:8])
	return "@file" in head or head.lstrip().startswith("/**")


def format_symbol_map_md(rel_path, side, scan):
	out = [f"# {rel_path}", ""]
	out.append(f"- Side: `{side}` | Lines: {scan['lines']}")
	if scan["globals"]:
		gnames = ", ".join(f"`{g}` (L{ln})" for ln, g in scan["globals"][:25])
		more = f" (+{len(scan['globals']) - 25} more)" if len(scan["globals"]) > 25 else ""
		out.append(f"- Top globals: {gnames}{more}")
	if scan["events"]:
		enames = ", ".join(f"`{e}` (L{ln})" for ln, e in scan["events"][:20])
		more = f" (+{len(scan['events']) - 20} more)" if len(scan["events"]) > 20 else ""
		out.append(f"- Events: {enames}{more}")
	if scan["net_events"]:
		nnames = ", ".join(f"`{e}` (L{ln})" for ln, e in scan["net_events"][:20])
		more = f" (+{len(scan['net_events']) - 20} more)" if len(scan["net_events"]) > 20 else ""
		out.append(f"- Net handlers: {nnames}{more}")
	if scan["commands"]:
		cnames = ", ".join(f"`/{c}` (L{ln})" for ln, c in scan["commands"][:25])
		more = f" (+{len(scan['commands']) - 25} more)" if len(scan["commands"]) > 25 else ""
		out.append(f"- Commands: {cnames}{more}")
	if scan["exports"]:
		xnames = ", ".join(f"`{x}` (L{ln})" for ln, x in scan["exports"][:20])
		out.append(f"- Exports: {xnames}")
	out.append("")

	if scan["classes"]:
		for c in scan["classes"]:
			ext = f" extends {c['extends']}" if c["extends"] else ""
			out.append(f"## class `{c['name']}`{ext} (L{c['start']}-L{c['end']})")
			out.append("")
			if c["methods"]:
				out.append("| Method | Lines |")
				out.append("| --- | --- |")
				for m in c["methods"]:
					prefix = ""
					if m["static"]:
						prefix += "static "
					if m["accessor"]:
						prefix += m["accessor"] + " "
					out.append(f"| `{prefix}{m['name']}({m['params']})` | L{m['start']}-L{m['end']} |")
				out.append("")

	if scan["functions"]:
		out.append("## Functions")
		out.append("")
		out.append("| Function | Lines |")
		out.append("| --- | --- |")
		for f in scan["functions"]:
			out.append(f"| `{f['name']}({f['params']})` | L{f['start']}-L{f['end']} |")
		out.append("")

	return "\n".join(out).rstrip() + "\n"


def get_script_sides(repo_dir):
	"""Build map of rel_js_path -> side string from all meta.xml files in repo."""
	sides = {}
	for meta in repo_dir.rglob("meta.xml"):
		if any(part in SKIP_DIRS for part in meta.relative_to(repo_dir).parts):
			continue
		info = parse_meta_xml(meta)
		base = meta.parent
		for src, stype in info["scripts"]:
			p = (base / src).resolve()
			try:
				rel = p.relative_to(repo_dir.resolve()).as_posix()
			except ValueError:
				continue
			if rel in sides:
				if stype not in sides[rel].split("/"):
					sides[rel] = "shared"
			else:
				sides[rel] = stype
	return sides


def guess_side(rel_path, meta_sides):
	if rel_path in meta_sides:
		return meta_sides[rel_path]
	low = rel_path.lower()
	if "/server/" in low or low.endswith("server.js"):
		return "server"
	if "/client/" in low or low.endswith("client.js"):
		return "client"
	if "/shared/" in low or low.endswith("shared.js"):
		return "shared"
	return "script"


def process_repo(
	repo_dir,
	index_rel="INDEX.md",
	symbols_dir_rel="symbols",
	add_headers=False,
	inline_symbol_threshold=1200,
	symbol_file_threshold=250,
	header_min_lines=40,
):
	repo_dir = Path(repo_dir).resolve()
	meta_sides = get_script_sides(repo_dir)

	js_files = []
	for root, dirs, files in os.walk(repo_dir):
		dirs[:] = [d for d in sorted(dirs) if d not in SKIP_DIRS]
		for fn in sorted(files):
			if not fn.endswith(".js"):
				continue
			p = Path(root) / fn
			rel = p.relative_to(repo_dir).as_posix()
			js_files.append((rel, p))

	# First pass: inspect sizes to decide inline vs split symbol maps
	total_lines = 0
	for rel, p in js_files:
		try:
			txt = p.read_text(encoding="utf-8", errors="replace")
			total_lines += len(txt.splitlines())
		except Exception:
			pass

	use_split_symbols = total_lines >= inline_symbol_threshold
	headers_added = 0
	sym_files_written = 0
	file_entries = []
	inline_sections = []

	sym_dir = repo_dir / symbols_dir_rel
	if use_split_symbols and sym_dir.exists():
		for old in sym_dir.glob("*.md"):
			old.unlink()

	for rel, p in js_files:
		text = p.read_text(encoding="utf-8", errors="replace")
		lines = text.splitlines()
		side = guess_side(rel, meta_sides)
		data_vendor = is_data_or_vendor(rel, lines)
		scan = scan_js_structure(text) if not data_vendor else {
			"lines": len(lines),
			"classes": [],
			"functions": [],
			"globals": [],
			"events": [],
			"net_events": [],
			"commands": [],
			"exports": [],
		}

		sym_map_rel = None
		if use_split_symbols and not data_vendor and scan["lines"] >= symbol_file_threshold and (scan["classes"] or scan["functions"]):
			slug = rel.replace("/", "-").replace(".js", ".md")
			sym_map_rel = f"{symbols_dir_rel}/{slug}"

		# Optionally prepend concise JSDoc header on non-data source files
		if add_headers and not data_vendor and scan["lines"] >= header_min_lines and not has_file_header(text):
			desc = extract_existing_desc(text)
			hdr = make_header(rel, side, scan, sym_map_rel, desc)
			new_text = hdr + text
			p.write_text(new_text, encoding="utf-8")
			text = new_text
			scan = scan_js_structure(text)
			headers_added += 1

		# Recompute summary after potential header add
		if sym_map_rel:
			sym_dir.mkdir(parents=True, exist_ok=True)
			(repo_dir / sym_map_rel).write_text(
				format_symbol_map_md(rel, side, scan),
				encoding="utf-8",
			)
			sym_files_written += 1
		elif not use_split_symbols and not data_vendor and (scan["classes"] or scan["functions"]):
			inline_sections.append(format_symbol_map_md(rel, side, scan))

		desc = extract_existing_desc(text)
		cnames = ", ".join(f"`{c['name']}`" for c in scan["classes"][:3])
		if len(scan["classes"]) > 3:
			cnames += f" (+{len(scan['classes']) - 3})"
		note = ""
		if data_vendor:
			note = "data/asset/vendor (skip reading whole file)"
		elif sym_map_rel:
			link_target = os.path.relpath(sym_map_rel, Path(index_rel).parent).replace("\\", "/")
			note = f"[symbols]({link_target})"
		elif cnames:
			note = cnames
		elif desc:
			note = desc
		else:
			note = f"{len(scan['functions'])} fn" if scan["functions"] else "script"

		file_entries.append((rel, side, scan["lines"], data_vendor, note))

	# Write INDEX.md
	index_path = repo_dir / index_rel
	index_path.parent.mkdir(parents=True, exist_ok=True)
	repo_name = repo_dir.name

	out = [f"# {repo_name} — File & Symbol Index", ""]
	out.append(f"Total JS lines: {total_lines:,} across {len(js_files)} files.")
	if use_split_symbols:
		out.append(f"Read only the linked symbol map in `{symbols_dir_rel}/` and then the exact line range you need.")
	out.append("")

	source_entries = [e for e in file_entries if not e[3]]
	data_entries = [e for e in file_entries if e[3]]

	out.append("## Source Files")
	out.append("")
	out.append("| File | Side | Lines | Symbols / Map |")
	out.append("| --- | --- | ---: | --- |")
	for rel, side, ln, _, note in source_entries:
		out.append(f"| `{rel}` | {side} | {ln:,} | {note} |")
	out.append("")

	if data_entries:
		out.append("## Data, Asset & Third-Party Files")
		out.append("")
		out.append("| File | Lines | Note |")
		out.append("| --- | ---: | --- |")
		for rel, _, ln, _, _ in data_entries:
			out.append(f"| `{rel}` | {ln:,} | Static data/assets; do not load whole file |")
		out.append("")

	if inline_sections:
		out.append("## Symbol & Line-Range Maps")
		out.append("")
		for sec in inline_sections:
			out.append(sec.replace("# ", "### ", 1).replace("\n## ", "\n#### "))
			out.append("")

	index_path.write_text("\n".join(out).rstrip() + "\n", encoding="utf-8")
	print(
		f"{repo_name}: files={len(js_files)} lines={total_lines} "
		f"split={use_split_symbols} sym_files={sym_files_written} headers_added={headers_added}"
	)


def main():
	ap = argparse.ArgumentParser()
	ap.add_argument("repo_dir")
	ap.add_argument("--index", default="INDEX.md")
	ap.add_argument("--symbols-dir", default="symbols")
	ap.add_argument("--add-headers", action="store_true")
	args = ap.parse_args()
	process_repo(
		args.repo_dir,
		index_rel=args.index,
		symbols_dir_rel=args.symbols_dir,
		add_headers=args.add_headers,
	)


if __name__ == "__main__":
	main()
