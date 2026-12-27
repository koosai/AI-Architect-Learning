"""Run after npm run build. Serve only the static build on an ephemeral loopback port."""
import html
import json
import os
import re
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class Site(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory="build", **kwargs)

    def log_message(self, *args):
        pass


def examples():
    # Pair the actual HTML editor contents with the corresponding MDX targets.
    docs = Path(".docusaurus/docusaurus-plugin-content-docs/default")
    for metadata in sorted(docs.glob("site-docs*json")):
        doc = json.loads(metadata.read_text())
        path = Path(doc["source"].removeprefix("@site/"))
        source = path.read_text()
        blocks = list(re.finditer(r"<PyRunner\b", source))
        if not blocks:
            continue
        url = doc["permalink"].strip("/")
        page = Path("build", url, "index.html")
        if not page.exists():
            page = Path("build", url + ".html")
        editors = re.findall(r"<textarea[^>]*>(.*?)</textarea>", page.read_text(), re.S)
        assert len(editors) == len(blocks), path
        for block, editor in zip(blocks, editors):
            props = source[block.end():].split("/>", 1)[0]
            target = re.search(r'expect="([^"]*)"', props)
            line = source.count("\n", 0, block.start()) + 1
            yield dict(location=f"{path}:{line}", code=html.unescape(editor),
                       expect=html.unescape(target[1]) if target else "")


RUN = """
async cases => Promise.all(cases.map(({location, code, expect}) => new Promise(resolve => {
  const worker = new Worker('/pyodide/runner.js');
  function finish(reason) {
    clearTimeout(timer);
    worker.terminate();
    resolve(reason ? {location, expect, reason} : null);
  }
  let timer = setTimeout(() => finish('loading timeout'), 60000);
  worker.onerror = e => finish(e.message || 'worker error');
  worker.onmessage = ({data: {status, output}}) => {
    if (status === 'running') {
      clearTimeout(timer);
      timer = setTimeout(() => finish('execution timeout'), 30000);
    } else if (status === 'completed' && output.toLowerCase().includes(expect.toLowerCase())) {
      finish(null);
    } else finish(status + ': ' + output.slice(-500));
  };
  worker.postMessage(code);
})))
"""


def check_examples(browser, origin):
    cases = list(examples())
    assert len(cases) >= 223 and sum(bool(c["expect"]) for c in cases) >= 220
    page = browser.new_page()
    page.goto(origin + "/pyodide/pyodide-lock.json")
    failures = []
    # Repeat the formerly flaky example in the same worker without relying on real clocks.
    spanner = next(c for c in cases if "google-spanner.mdx" in c["location"])
    repeated = dict(spanner, code="\n".join([spanner["code"]] * 30))
    assert page.evaluate(RUN, [repeated]) == [None]
    for start in range(0, len(cases), 3):
        for failure in page.evaluate(RUN, cases[start:start + 3]):
            if failure:
                print(failure, flush=True)
                failures.append(failure)
        if start % 30 == 0:
            print(f"{min(len(cases), start + 3)}/{len(cases)} examples checked", flush=True)
    page.close()
    assert not failures, failures
    print(f"{len(cases)} examples passed")


def check_ui(browser, origin):
    page = browser.new_page()
    page.set_default_timeout(45000)

    def visit(route):
        page.goto(origin + "/" + route + "/", wait_until="domcontentloaded")
        page.wait_for_function("document.documentElement.dataset.hasHydrated === 'true'")

    def text(s):
        return page.get_by_text(s, exact=True).first

    for attempt in range(2):
        visit("rag/reranking")
        if not attempt:
            text("运行代码").click()
            page.get_by_text("输出匹配目标").first.wait_for()
            editor = page.locator("textarea").first
            editor.fill("print('wrong')")
            text("运行代码").click()
            page.get_by_text("未达到目标").first.wait_for()
            editor.fill("while True: pass")
            text("运行代码").click()
            text("运行中…").wait_for()
            text("停止运行").click()
            text("已手动停止。").wait_for()
            text("重置").first.click()
        for i, answer in enumerate(["联合编码查询与文档", "检查初检候选", "扩大候选 N"]):
            options = page.locator('[class*="optionsList"] button')
            assert [s[:3] for s in options.all_text_contents()] == ["A. ", "B. ", "C. ", "D. "]
            options.filter(has_text=answer).click()
            text("提交答案").click()
            text("🎉 回答正确").wait_for()
            if i < 2:
                text("下一题").click()
        page.get_by_text("已保存本课最佳成绩").wait_for()
        if not attempt:
            page.get_by_text("标记本节完成").click()
        text("✓ 本节已完成").wait_for()
        state = page.evaluate("JSON.parse(localStorage.getItem('aia.progress.v1'))")
        assert state["xp"] == 70 and state["quiz"]["rag/reranking"]["score"] == 3

    visit("progress")
    text("100%").wait_for()
    visit("roadmap")
    links = page.locator('a[class*="tlCard"]')
    links.first.wait_for()
    routes = links.evaluate_all("els => els.map(a => a.pathname)")
    assert len(set(routes)) == 13 and "/roadmap" not in routes
    lessons = json.loads(Path("src/data/lessons.json").read_text())
    for lesson in lessons:
        assert Path("build" + lesson["slug"], "index.html").exists(), lesson
    for month in [1, 12]:
        state["completed"] = {l["id"]: 1 for l in lessons if l["month"] <= month}
        page.evaluate("p => localStorage.setItem('aia.progress.v1', JSON.stringify(p))", state)
        visit("dashboard")
        if month == 1:
            next_url = next(l["slug"] for l in lessons if l["month"] == 2)
            assert text("继续学习 →").get_attribute("href") == next_url
        else:
            text("回顾课程 →").wait_for()
    # Verify the concepts being graded, independent of the displayed letter.
    for route, answers in [
        ("consensus-coordination", ["多数派必有交集", "每个候选者独立随机"]),
        ("replication", ["读己之写未得到保障", "读写集合至少有一个共同副本"]),
        ("retry-backoff-timeout", ["最多产生 64 次数据库调用"]),
    ]:
        visit("core-components/" + route)
        options = page.locator('[class*="optionsList"] button')
        original = options.all_text_contents()
        for i, answer in enumerate(answers):
            if i:
                text("下一题").click()
            options.filter(has_text=answer).click()
            text("提交答案").click()
            text("🎉 回答正确").wait_for()
        if len(answers) > 1:
            text("上一题").click()
            assert original == options.all_text_contents() and options.first.is_disabled()
            text("🎉 回答正确").wait_for()

    visit("profile")
    text("+ 新增配置").click()
    page.locator('input[type="password"]').fill("local-test-only")
    text("保存并启用").click()
    assert not page.evaluate("JSON.parse(localStorage.getItem('aia.llm.v1')).configs[0].apiKey")
    text("编辑").click()
    assert page.locator('input[type="password"]').input_value() == "local-test-only"
    page.get_by_role("checkbox", name="在此浏览器记住").check()
    text("保存并启用").click()
    assert page.evaluate("JSON.parse(localStorage.getItem('aia.llm.v1')).configs[0].apiKey") == "local-test-only"
    page.close()
    print("UI checks passed", flush=True)


if __name__ == "__main__":
    pages = list(Path("build").rglob("*.html"))
    assert pages
    for path in pages:
        data = path.read_bytes()
        assert b"\x00" not in data and b"your-docusaurus-site.example.com" not in data, path
    with ThreadingHTTPServer(("127.0.0.1", 0), Site) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        origin = f"http://127.0.0.1:{server.server_port}"
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        check_ui(browser, origin)
        check_examples(browser, origin)
        browser.close()
        server.shutdown()
