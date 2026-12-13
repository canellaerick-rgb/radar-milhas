#!/usr/bin/env python3
"""Fetch configured Google Alerts RSS feeds and publish discovery-only candidates."""
import json, re, hashlib, urllib.request, urllib.error
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
CONFIG=ROOT/"feeds.json"
OUT=ROOT/"data/discoveries.json"
KEYWORDS=[
 "smiles","livelo","azul fidelidade","esfera","latam pass","milhas","pontos",
 "transferência bonificada","bonus de transferência","bônus de transferência",
 "compra de pontos","compra de milhas","clube smiles","clube livelo","cashback",
 "pontos por real","milheiro","promoção","promocao"
]
def txt(el, names):
    for name in names:
        node=el.find(name)
        if node is not None and node.text: return node.text.strip()
    return ""
def clean(s):
    s=re.sub(r"<[^>]+>"," ",s or "")
    return re.sub(r"\s+"," ",s).strip()
def parse_date(s):
    if not s:return ""
    try:return parsedate_to_datetime(s).astimezone(timezone.utc).isoformat()
    except Exception:return s
def detect_program(text, fallback):
    low=text.lower()
    for key,name in [("smiles","Smiles"),("livelo","Livelo"),("azul","Azul"),("esfera","Esfera"),("latam","LATAM Pass")]:
        if key in low:return name
    return fallback or "Outro"
def main():
    cfg=json.loads(CONFIG.read_text(encoding="utf-8"))
    feeds=cfg.get("feeds",[])
    items=[];errors=[]
    for feed in feeds:
        url=(feed.get("url") or "").strip()
        if not url: continue
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"RadarMilhas/2.0 (+public promotion discovery; contact: repository owner)"})
            with urllib.request.urlopen(req,timeout=25) as resp: raw=resp.read()
            root=ET.fromstring(raw)
            entries=root.findall(".//item")
            if not entries:
                entries=root.findall(".//{http://www.w3.org/2005/Atom}entry")
            for entry in entries:
                title=clean(txt(entry,["title","{http://www.w3.org/2005/Atom}title"]))
                desc=clean(txt(entry,["description","summary","{http://www.w3.org/2005/Atom}summary","content"]))
                link=txt(entry,["link"])
                if not link:
                    l=entry.find("{http://www.w3.org/2005/Atom}link")
                    if l is not None: link=l.attrib.get("href","")
                pub=txt(entry,["pubDate","published","updated","{http://www.w3.org/2005/Atom}published","{http://www.w3.org/2005/Atom}updated"])
                combined=(title+" "+desc).lower()
                if not any(k in combined for k in KEYWORDS): continue
                identity=(link or title).strip()
                if not identity: continue
                item_id=hashlib.sha256(identity.encode("utf-8")).hexdigest()[:18]
                items.append({
                    "id":item_id,"title":title[:300],"summary":desc[:700],"link":link,
                    "published":parse_date(pub),"found_at":datetime.now(timezone.utc).isoformat(),
                    "program":detect_program(combined,feed.get("program")),
                    "source_name":feed.get("source_name","Feed RSS"),
                    "verification_status":"discovery_only",
                    "verification_note":"Resultado de busca; não comprova campanha ativa. Conferir página e regulamento oficiais."
                })
        except Exception as exc:
            errors.append({"source":feed.get("source_name","feed"),"error":str(exc)[:240]})
    # De-duplicate by stable id, newest first; keep a useful rolling window.
    unique={x["id"]:x for x in items}
    ordered=sorted(unique.values(),key=lambda x:x.get("published") or x["found_at"],reverse=True)[:250]
    result={"generated_at":datetime.now(timezone.utc).isoformat(),"status":"ok" if not errors else "partial",
            "feed_count":sum(1 for f in feeds if (f.get("url") or "").strip()),
            "items":ordered,"errors":errors,
            "method":"Google Alerts RSS keyword discovery; no offer is marked verified automatically."}
    OUT.parent.mkdir(parents=True,exist_ok=True)
    OUT.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"Feeds: {result['feed_count']} | discoveries: {len(ordered)} | errors: {len(errors)}")
if __name__=="__main__": main()
