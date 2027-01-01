import unittest
from unittest.mock import patch

from app.services.github_service import (
    _build_architecture_graph,
    _build_file_tree,
    analyze_repository,
    analyze_python_source,
    extract_jsts_imports,
    parse_github_url,
)


class TestGitHubService(unittest.TestCase):
    def test_extensionless_readme(self):
        tree = {"tree": [{"type": "blob", "path": "README", "size": 13}]}
        with patch("app.services.github_service._fetch_github_json",
                   side_effect=[{"default_branch": "main"}, {}, tree, []]):
            report = analyze_repository("octocat/Hello-World")
        self.assertEqual(report["doc_files"], ["README"])
        docs = next(n for n in report["architecture"]["nodes"] if n["id"] == "docs-summary")
        self.assertEqual(docs["data"]["files"], ["README"])

    def test_parse_github_url_valid(self) -> None:
        self.assertEqual(parse_github_url("https://github.com/psf/requests"), ("psf", "requests"))
        self.assertEqual(parse_github_url("https://github.com/psf/requests.git/"), ("psf", "requests"))
        self.assertEqual(parse_github_url("fastapi/fastapi"), ("fastapi", "fastapi"))

    def test_parse_github_url_invalid(self) -> None:
        with self.assertRaises(ValueError):
            parse_github_url("https://gitlab.com/org/repo")
        with self.assertRaises(ValueError):
            parse_github_url("https://github.com/only-owner")
        with self.assertRaises(ValueError):
            parse_github_url("   ")

    def test_analyze_python_source_ast(self) -> None:
        sample = (
            "import os\n"
            "from fastapi import APIRouter\n"
            "class Service:\n"
            "    pass\n"
            "def compute(x, y):\n"
            "    if x > 0 and y > 0:\n"
            "        for i in range(x):\n"
            "            if i == y:\n"
            "                return i\n"
            "    return 0\n"
        )
        res = analyze_python_source("app/main.py", sample)
        self.assertTrue(res["parsed"])
        self.assertEqual(res["imports"], ["fastapi", "os"])
        self.assertEqual(res["classes"], 1)
        self.assertEqual(len(res["functions"]), 1)
        fn = res["functions"][0]
        self.assertEqual(fn["name"], "compute")
        # 1 base + if + and + for + if = 5
        self.assertEqual(fn["branch_score"], 5)

    def test_extract_jsts_imports(self) -> None:
        sample = (
            'import React, { useState } from "react";\n'
            'import { Node } from "@xyflow/react";\n'
            'import { helper } from "./utils";\n'
            'const fs = require("fs");\n'
        )
        res = extract_jsts_imports("src/App.tsx", sample)
        self.assertEqual(sorted(res["imports"]), ["./utils", "@xyflow/react", "fs", "react"])

    def test_build_file_tree_and_architecture_links(self) -> None:
        entries = [
            {"path": "README.md", "type": "blob", "size": 120},
            {"path": "src/main.py", "type": "blob", "size": 400},
            {"path": "tests/test_main.py", "type": "blob", "size": 300},
        ]
        tree, truncated = _build_file_tree(entries)
        self.assertFalse(truncated)
        self.assertEqual([n["name"] for n in tree], ["src/", "tests/", "README.md"])

        graph = _build_architecture_graph(
            owner="acme",
            repo="demo",
            top_dirs=[("src", 1), ("tests", 1)],
            dir_files={"root": ["README.md"], "src": ["src/main.py"], "tests": ["tests/test_main.py"]},
            primary_language="Python",
            has_docs=True,
            config_count=1,
            internal_edges=[{"source": "tests", "target": "src"}],
        )
        src_node = next(n for n in graph["nodes"] if n["data"]["title"] == "src/")
        self.assertEqual(src_node["data"]["files"], ["src/main.py"])
        dep_edges = [e for e in graph["edges"] if e.get("label") == "imports"]
        self.assertEqual(len(dep_edges), 1)


if __name__ == "__main__":
    unittest.main()
