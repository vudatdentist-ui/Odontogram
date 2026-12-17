#!/usr/bin/env python3
"""Portable agent harness: no third-party dependencies or production write actions."""
import argparse
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import urllib.request
import urllib.parse
import unittest

ROOT = Path.cwd()
STATUS = {"PROPOSED","READY","IN_PROGRESS","BLOCKED","IMPLEMENTED","VERIFIED","DONE","DEFERRED"}
RESULT = {"PASS","FAIL","NOT_RUN","BLOCKED"}
SHA = re.compile(r"^[0-9a-f]{40}$")
HASH = re.compile(r"^[0-9a-f]{64}$")
STATE = ".harness/state.json"
CONFIG = ".harness/project.json"
CONTROL = (".harness/", ".github/", "AGENTS.md", "docs/harness/")

def require(ok, message):
    if not ok:
        raise ValueError(message)

def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))

def now():
    return dt.datetime.now(dt.timezone.utc).isoformat()

def safe_path(p):
    return isinstance(p,str) and bool(p) and not p.startswith(("/", "\\")) and "\\" not in p and all(x not in ("", ".", "..") for x in p.rstrip("/").split("/"))

def within(path, prefix):
    return path == prefix.rstrip("/") or path.startswith(prefix.rstrip("/") + "/")

def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()

def validate(c,s,check_paths=True):
    require(c["version"]==5 and s["version"]==5 and c["repository"]==s["repository"], "version/repository mismatch")
    require(bool(c["goal"]) and bool(c["default_branch"]), "missing project goal or branch")
    dt.date.fromisoformat(s["reviewed_at"])
    require(SHA.fullmatch(s["baseline_sha"]), "invalid baseline SHA")
    for p in c["sources"] + c["recovery_runbooks"]:
        require(safe_path(p) and (not check_paths or (ROOT/p).exists()), "missing/unsafe source: "+p)
    require(all(safe_path(p) for p in c["protected_paths"]), "invalid protected path")
    checks=c["checks"]
    for k,v in checks.items():
        require(bool(k) and isinstance(v["argv"],list) and bool(v["argv"]) and all(isinstance(x,str) and x for x in v["argv"]), "bad check command")
        require(v["cwd"]=="." or safe_path(v["cwd"]), "invalid check directory")
        require(not check_paths or (ROOT/v["cwd"]).is_dir(), "missing check directory")
        require(type(v["timeout"]) is int and 1<=v["timeout"]<=900, "invalid timeout")
        require(v["mode"] in ("local","manual"), "invalid check mode")
    tasks=s["tasks"]
    by={t["id"]:t for t in tasks}
    require(len(by)==len(tasks), "duplicate task ID")
    for t in tasks:
        require(t["status"] in STATUS and bool(t["goal"]) and bool(t["acceptance"]), "invalid task: "+t["id"])
        require(all(isinstance(a,str) and a.strip() for a in t["acceptance"]), "empty acceptance")
        require(t["scope"] and all(safe_path(p) for p in t["scope"]), "invalid scope")
        require(t["checks"] and set(t["checks"])<=set(checks), "unknown/missing check")
        require(set(t["depends_on"])<=set(by) and t["id"] not in t["depends_on"], "invalid dependency")
        if t["status"] not in ("PROPOSED","DEFERRED"):
            require(isinstance(t.get("approval"),str) and t["approval"].strip(), "approved task needs authorization reference")
        if t["status"]=="BLOCKED":
            require(bool(t.get("blockers")), "blocked task needs blocker")
        records=t.get("evidence",[])
        require(len({r["check"] for r in records})==len(records), "duplicate evidence")
        for r in records:
            require(r["check"] in t["checks"] and r["result"] in RESULT, "bad evidence")
            if r["result"] in ("PASS","FAIL"):
                require(SHA.fullmatch(r["tested_sha"]) and HASH.fullmatch(r["output_sha256"]) and bool(r["reference"]), "incomplete evidence")
                require(type(r["exit_code"]) is int and (r["exit_code"]==0)==(r["result"]=="PASS"), "inconsistent exit status")
        if t["status"] in ("VERIFIED","DONE"):
            require(all(by[d]["status"]=="DONE" for d in t["depends_on"]), "unfinished dependencies")
            require({r["check"] for r in records if r["result"]=="PASS"}==set(t["checks"]), "missing PASS evidence")
            require(len({r["tested_sha"] for r in records})==1 and bool(t.get("acceptance_evidence")), "missing single-SHA acceptance evidence")
    def visit(k,trail):
        require(k not in trail, "dependency cycle")
        for d in by[k]["depends_on"]:
            visit(d,trail|{k})
    for k in by:
        visit(k,set())
    selected=s.get("selected_task")
    require(selected is None or selected in by, "unknown selected task")
    if selected is not None:
        require(by[selected]["status"] not in ("PROPOSED","DEFERRED"), "selected task not approved")
    for item in s["crypto_inventory"]:
        require(item["status"] in ("UNKNOWN","PLANNED","VERIFIED") and bool(item["boundary"]), "invalid crypto entry")
        if item["status"]=="VERIFIED":
            require(bool(item.get("evidence")) and bool(item.get("algorithm")), "crypto claim without evidence")
    return by

def plan(c,s):
    by=validate(c,s)
    ready=[t["id"] for t in by.values() if t["status"] in ("READY","IN_PROGRESS","IMPLEMENTED") and all(by[d]["status"]=="DONE" for d in t["depends_on"])]
    return {"goal":c["goal"],"selected_task":s.get("selected_task"),"eligible_tasks":ready,"proposals":[t["id"] for t in by.values() if t["status"]=="PROPOSED"],"next_action":s["next_action"],"blockers":s["blockers"],"authorization":"Task selection is not deployment approval."}

def gate(c,s,paths,base_config=None):
    by=validate(c,s)
    protected=set(CONTROL)|set(c["protected_paths"])
    if base_config:
        protected.update(base_config["protected_paths"])
    risky=[p for p in paths if any(within(p,q) for q in protected)]
    material=[p for p in paths if not any(within(p,q) for q in CONTROL) and not p.lower().endswith(".md")]
    if material:
        require(STATE in paths, "material change must update state.json")
        t=by.get(s.get("selected_task"))
        require(t and t["status"] in ("READY","IN_PROGRESS","IMPLEMENTED","VERIFIED","DONE"), "material change needs an approved selected task")
        require(all(by[d]["status"]=="DONE" for d in t["depends_on"]), "task dependencies not done")
        require(all(any(within(p,q) for q in t["scope"]) for p in material), "change outside approved task scope")
    return {"structural_gate":"PASS","protected_review_required":risky,"release_authorized":False,"note":"Independent review, trusted branch rules, real CI and release authorization remain external gates."}

def run_checks(c,s,task_id):
    by=validate(c,s)
    t=by.get(task_id)
    require(t and s.get("selected_task")==task_id and t["status"] in ("READY","IN_PROGRESS","IMPLEMENTED"), "select an approved active task")
    require(all(by[d]["status"]=="DONE" for d in t["depends_on"]), "unfinished dependencies")
    require(not git("status","--porcelain"), "run checks on a clean disposable checkout")
    sha=git("rev-parse","HEAD")
    records=[]
    for k in t["checks"]:
        v=c["checks"][k]
        if v["mode"]=="manual":
            records.append({"check":k,"result":"NOT_RUN","reason":"Requires separately authorized runtime/review evidence."})
            continue
        with tempfile.TemporaryDirectory() as td, tempfile.TemporaryFile() as f:
            env={key:os.environ[key] for key in ("PATH","SYSTEMROOT","SystemRoot","TMP","TEMP","LANG") if key in os.environ}
            env.update({"HOME":td,"USERPROFILE":td,"CI":"true"})
            try:
                rc=subprocess.run(v["argv"],cwd=ROOT/v["cwd"],env=env,stdout=f,stderr=subprocess.STDOUT,timeout=v["timeout"],check=False).returncode
            except (OSError,subprocess.TimeoutExpired):
                records.append({"check":k,"result":"BLOCKED","reason":"Command unavailable or timed out."})
                continue
            f.seek(0)
            digest=hashlib.sha256()
            for chunk in iter(lambda:f.read(65536),b""):
                digest.update(chunk)
            records.append({"check":k,"result":"PASS" if rc==0 else "FAIL","exit_code":rc,"tested_sha":sha,"output_sha256":digest.hexdigest(),"reference":"local-run:"+task_id+":"+k+":"+now()})
    return {"task":task_id,"tested_sha":sha,"evidence":records,"note":"Local self-reported evidence; retain separately trusted CI/review evidence. No deployment."}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

def probe(p):
    u=urllib.parse.urlsplit(p["url"])
    require(u.scheme=="https" and u.hostname in p["allowed_hosts"] and not u.username and not u.password and not u.query and not u.fragment and u.port in (None,443), "unsafe probe URL")
    try:
        opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
        with opener.open(urllib.request.Request(p["url"],headers={"User-Agent":"AgentHarness/5"}),timeout=10) as r:
            require(200<=r.status<300,"bad HTTP status")
            if p.get("expect"):
                b=r.read(65537)
                require(len(b)<=65536,"health response too large")
                j=json.loads(b)
                require(all(j.get(k)==v for k,v in p["expect"].items()),"health contract mismatch")
        return {"id":p["id"],"result":"PASS"}
    except Exception:
        return {"id":p["id"],"result":"FAIL","reason":"HTTP/transport/health-contract check failed"}

def monitor(c,s,network=False):
    validate(c,s)
    age=(dt.date.today()-dt.date.fromisoformat(s["reviewed_at"])).days
    probes=[probe(p) if network else {"id":p["id"],"result":"NOT_RUN"} for p in c.get("health_probes",[])]
    alerts=[]
    if age>c["review_interval_days"] or age<0:
        alerts.append("Review project state against current Git/CI/runtime evidence.")
    if any(p["result"]=="FAIL" for p in probes):
        alerts.append("Investigate health failure; use authorized recovery runbook, never blindly restart.")
    if any(x["status"]!="VERIFIED" for x in s["crypto_inventory"]):
        alerts.append("Crypto inventory incomplete; assess migration and compatibility.")
    if not probes:
        alerts.append("Runtime health not configured; obtain authorized environment evidence.")
    return {"observed_at":now(),"state_age_days":age,"probes":probes,"alerts":alerts,"recovery_runbooks":c["recovery_runbooks"],"automatic_mutation":False}

def self_test():
    class Tests(unittest.TestCase):
        def fixture(self):
            c={"version":5,"repository":"fixture","goal":"g","default_branch":"main","sources":[],"recovery_runbooks":[],"protected_paths":["secure/"],"checks":{"unit":{"argv":["python","-V"],"cwd":".","timeout":10,"mode":"local"}}}
            s={"version":5,"repository":"fixture","reviewed_at":"2026-12-07","baseline_sha":"a"*40,"selected_task":None,"tasks":[{"id":"T","status":"PROPOSED","goal":"g","acceptance":["a"],"scope":["src/"],"checks":["unit"],"depends_on":[]}],"crypto_inventory":[]}
            return c,s
        def test_proposed(self):
            c,s=self.fixture()
            self.assertIn("T",validate(c,s,False))
            s["selected_task"]="T"
            with self.assertRaises(ValueError): validate(c,s,False)
        def test_done_needs_evidence(self):
            c,s=self.fixture()
            s["tasks"][0].update(status="DONE",approval="owner issue")
            with self.assertRaises(ValueError): validate(c,s,False)
        def test_scope_and_control(self):
            c,s=self.fixture()
            self.assertTrue(gate(c,s,[".harness/harness.py"])["protected_review_required"])
            with self.assertRaises(ValueError): gate(c,s,["src/a.py"])
            s["selected_task"]="T"
            s["tasks"][0].update(status="READY",approval="owner issue")
            self.assertEqual(gate(c,s,[STATE,"src/a.py"])["structural_gate"],"PASS")
            with self.assertRaises(ValueError): gate(c,s,[STATE,"outside/a.py"])
        def test_paths(self):
            self.assertFalse(safe_path("../x"))
            self.assertFalse(within("src-other/x","src/"))
        def test_unsafe_probe(self):
            with self.assertRaises(ValueError): probe({"url":"http://localhost/","allowed_hosts":["localhost"]})
    suite=unittest.defaultTestLoader.loadTestsFromTestCase(Tests)
    return unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful()

def main():
    p=argparse.ArgumentParser()
    p.add_argument("command",choices=["validate","plan","gate","run","monitor","recovery","self-test"])
    p.add_argument("--base")
    p.add_argument("--task")
    p.add_argument("--probe",action="store_true")
    a=p.parse_args()
    if a.command=="self-test": return 0 if self_test() else 1
    c,s=read(CONFIG),read(STATE)
    validate(c,s)
    if a.command=="validate": out={"validation":"PASS","repository":c["repository"]}
    elif a.command=="plan": out=plan(c,s)
    elif a.command=="gate":
        require(a.base and SHA.fullmatch(a.base),"gate requires full base SHA")
        paths=git("diff","--name-only","-z",a.base+"...HEAD").split("\0")
        try: old=json.loads(git("show",a.base+":"+CONFIG))
        except subprocess.CalledProcessError: old=None
        out=gate(c,s,[x for x in paths if x],old)
    elif a.command=="run":
        out=run_checks(c,s,a.task)
    elif a.command=="monitor": out=monitor(c,s,a.probe)
    else: out={"runbooks":c["recovery_runbooks"],"steps":["Freeze risky changes; inspect trusted health and release evidence.","Identify last known good release and affected data; verify backup and restore path in isolation.","Obtain independent authorization; use existing scoped recovery workflow.","Verify exact release, data integrity and user journey; record evidence and incident follow-up."],"automatic_mutation":False}
    print(json.dumps(out,indent=2,ensure_ascii=False))
    if a.command=="monitor" and any(x["result"]=="FAIL" for x in out["probes"]): return 1
    if a.command=="run" and any(x["result"]!="PASS" for x in out["evidence"]): return 1
    return 0

if __name__=="__main__":
    try:
        raise SystemExit(main())
    except (ValueError,KeyError,TypeError,OSError,subprocess.CalledProcessError) as e:
        print(json.dumps({"status":"FAIL","reason":str(e)}))
        raise SystemExit(1)
